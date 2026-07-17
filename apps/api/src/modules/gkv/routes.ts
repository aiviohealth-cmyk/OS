import type { FastifyInstance } from "fastify";
import { gkvDirectory, gkvSyncChanges, kostentraeger, type Kostentraeger } from "@orai/db";
import { eq, and, desc, isNull } from "drizzle-orm";

interface AcceptChangesBody {
  changeIds?: string[];
  ikNummer?: string;
  applyToAll?: boolean;
}

interface OutdatedEntriesResponse {
  outdatedEntries: {
    changeId: string;
    gkvIkNummer: string;
    gkvName: string;
    fieldName: string;
    oldValue: string | null;
    newValue: string | null;
    syncTimestamp: Date;
    affectedKostentraeger: {
      id: string;
      name: string;
      tenantId: string;
    }[];
  }[];
  totalCount: number;
}

interface AcceptChangesResponse {
  success: boolean;
  acceptedCount: number;
  updated: number;
  entries: {
    ikNummer: string;
    updatedFields: string[];
  }[];
  message: string;
}

export default async function gkvRoutes(fastify: FastifyInstance) {
  const { db } = fastify;

  // GET /api/gkv/outdated-customer-entries - Get list of outdated customer entries
  fastify.get(
    "/api/gkv/outdated-customer-entries",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get list of outdated customer entries based on GKV sync changes",
        tags: ["GKV"],
        headers: {
          type: "object",
          properties: {
            "x-tenant-id": { type: "string" },
          },
          required: ["x-tenant-id"],
        },
      },
    },
    async (request, reply) => {
      try {
        const tenantId = request.headers["x-tenant-id"] as string;

        if (!tenantId) {
          return reply.code(400).send({
            error: "X-Tenant-Id header is required",
          });
        }

        const changes = await db.query.gkvSyncChanges.findMany({
          where: isNull(gkvSyncChanges.acceptedAt),
          orderBy: [desc(gkvSyncChanges.syncTimestamp)],
          limit: 100,
        });

        const ikNumbers = [...new Set(changes.map((c) => c.gkvIkNummer))];

        const allKostentraeger = await db.query.kostentraeger
          .findMany({
            where: and(
              ikNumbers.length > 0 ? undefined : eq(kostentraeger.id, ""),
              eq(kostentraeger.tenantId, tenantId)
            ),
          })
          .catch(() => []);

        const kostentraegerByIk = new Map<string, (typeof kostentraeger.$inferSelect)[]>();
        for (const kt of allKostentraeger) {
          if (!kostentraegerByIk.has(kt.ikNummer)) {
            kostentraegerByIk.set(kt.ikNummer, []);
          }
          kostentraegerByIk.get(kt.ikNummer)!.push(kt);
        }

        const outdatedEntries: OutdatedEntriesResponse["outdatedEntries"] = [];

        for (const change of changes) {
          const affectedKostentraeger = kostentraegerByIk.get(change.gkvIkNummer) || [];

          if (affectedKostentraeger.length > 0) {
            outdatedEntries.push({
              changeId: change.id!,
              gkvIkNummer: change.gkvIkNummer,
              gkvName: change.gkvName,
              fieldName: change.fieldName,
              oldValue: change.oldValue,
              newValue: change.newValue,
              syncTimestamp: change.syncTimestamp!,
              affectedKostentraeger: affectedKostentraeger.map((kt) => ({
                id: kt.id,
                name: kt.name,
                tenantId: kt.tenantId,
              })),
            });
          }
        }

        return reply.send({
          outdatedEntries,
          totalCount: outdatedEntries.length,
        });
      } catch (error) {
        fastify.log.error({ error }, "Error fetching outdated customer entries");
        return reply.code(500).send({
          error: "Internal server error",
        });
      }
    }
  );

  // POST /api/gkv/accept-changes - Accept and apply GKV changes
  fastify.post(
    "/api/gkv/accept-changes",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Accept GKV sync changes and update customer data",
        tags: ["GKV"],
        headers: {
          type: "object",
          properties: {
            "x-tenant-id": { type: "string" },
          },
          required: ["x-tenant-id"],
        },
        body: {
          type: "object",
          properties: {
            changeIds: { type: "array", items: { type: "string" } },
            ikNummer: { type: "string" },
            applyToAll: { type: "boolean" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const tenantId = request.headers["x-tenant-id"] as string;
        const userId = request.user?.id || (request.user as any).sub;

        if (!tenantId) {
          return reply.code(400).send({
            success: false,
            acceptedCount: 0,
            message: "X-Tenant-Id header is required",
          });
        }

        const { changeIds, ikNummer, applyToAll } = request.body as AcceptChangesBody;
        let changesToUpdate: Awaited<ReturnType<typeof db.query.gkvSyncChanges.findMany>> = [];

        if (applyToAll) {
          const allChanges = await db.query.gkvSyncChanges.findMany({
            where: isNull(gkvSyncChanges.acceptedAt),
          });
          const ikNumbers = allChanges.map((c) => c.gkvIkNummer);
          const tenantKostentraeger = await db.query.kostentraeger.findMany({
            where: and(
              ikNumbers.length > 0 ? undefined : eq(kostentraeger.id, ""),
              eq(kostentraeger.tenantId, tenantId)
            ),
          });
          const tenantIkNumbers = new Set(tenantKostentraeger.map((kt) => kt.ikNummer));
          changesToUpdate = allChanges.filter((c) => tenantIkNumbers.has(c.gkvIkNummer));
        } else if (changeIds && changeIds.length > 0) {
          const results = await Promise.all(
            changeIds.map((id) =>
              db.query.gkvSyncChanges.findFirst({
                where: eq(gkvSyncChanges.id, id),
              })
            )
          );
          changesToUpdate = results.filter(
            (c): c is NonNullable<typeof c> => c !== null && c !== undefined
          );
        } else if (ikNummer) {
          changesToUpdate = await db.query.gkvSyncChanges.findMany({
            where: and(eq(gkvSyncChanges.gkvIkNummer, ikNummer), isNull(gkvSyncChanges.acceptedAt)),
          });
        } else {
          return reply.code(400).send({
            success: false,
            acceptedCount: 0,
            message: "Either changeIds, ikNummer, or applyToAll must be provided",
          });
        }

        if (changesToUpdate.length === 0) {
          return reply.send({
            success: true,
            acceptedCount: 0,
            updated: 0,
            entries: [],
            message: "No pending changes found",
          });
        }

        const updatedEntries: { ikNummer: string; updatedFields: string[] }[] = [];
        const processedIkNumbers = new Set<string>();

        for (const change of changesToUpdate) {
          const fieldName = change.fieldName as string;

          const kostentraegerRecords = await db.query.kostentraeger.findMany({
            where: and(
              eq(kostentraeger.ikNummer, change.gkvIkNummer),
              eq(kostentraeger.tenantId, tenantId)
            ),
          });

          for (const kt of kostentraegerRecords) {
            let updated = false;

            if (fieldName === "name") {
              await db
                .update(kostentraeger)
                .set({ name: change.newValue || undefined })
                .where(eq(kostentraeger.id, kt.id));
              updated = true;
            } else if (fieldName === "address") {
              const currentAddress = kt.address || {};
              const newAddress = { ...currentAddress, street: change.newValue };
              await db
                .update(kostentraeger)
                .set({ address: newAddress })
                .where(eq(kostentraeger.id, kt.id));
              updated = true;
            } else if (fieldName === "contact") {
              const currentContact = kt.contact || {};
              const newContact = { ...currentContact, phone: change.newValue };
              await db
                .update(kostentraeger)
                .set({ contact: newContact })
                .where(eq(kostentraeger.id, kt.id));
              updated = true;
            }

            if (updated && !processedIkNumbers.has(change.gkvIkNummer)) {
              updatedEntries.push({
                ikNummer: change.gkvIkNummer,
                updatedFields: [fieldName],
              });
              processedIkNumbers.add(change.gkvIkNummer);
            } else if (updated && processedIkNumbers.has(change.gkvIkNummer)) {
              const entry = updatedEntries.find((e) => e.ikNummer === change.gkvIkNummer);
              if (entry) {
                entry.updatedFields.push(fieldName);
              }
            }
          }

          await db
            .update(gkvSyncChanges)
            .set({
              acceptedAt: new Date(),
              acceptedByUserId: userId,
            })
            .where(eq(gkvSyncChanges.id, change.id!));
        }

        return reply.send({
          success: true,
          acceptedCount: changesToUpdate.length,
          updated: updatedEntries.length,
          entries: updatedEntries,
          message: `Successfully accepted ${changesToUpdate.length} change(s) and updated ${updatedEntries.length} kostentraeger record(s)`,
        });
      } catch (error) {
        fastify.log.error({ error }, "Error accepting changes");
        return reply.code(500).send({
          success: false,
          acceptedCount: 0,
          updated: 0,
          entries: [],
          message: "Internal server error",
        });
      }
    }
  );
}
