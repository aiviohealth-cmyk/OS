// @ts-nocheck
import type { FastifyRequest, FastifyReply } from "fastify";
import {
  and,
  db,
  desc,
  eq,
  isNull,
  leistungskomplexe,
  pflegedienstPunktwerte,
  privatleistungen,
  tenantConfig,
  tenants,
} from "@aivio/db";
import { uploadFile, getPresignedUrl } from "../../documentation/services/storage.js";

export async function registerTenantSettingsRoutes(fastify: any) {
  // GET /api/v1/settings/tenant — tenant info + config merged
  fastify.get(
    "/api/v1/settings/tenant",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));

        if (!tenant)
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Tenant not found" } });

        const [config] = await db
          .select()
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        return reply.send({
          id: tenant.id,
          name: tenant.name,
          bundesland: tenant.bundesland,
          ikNummer: tenant.ikNummer,
          config: config ?? null,
          leistungsgrundlagen: config?.leistungsgrundlagen ?? ["sgb_xi", "sgb_v"],
        });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // PUT /api/v1/settings/tenant/config — upsert Organisationsdaten (+ name/ikNummer on tenants table)
  fastify.put(
    "/api/v1/settings/tenant/config",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          properties: {
            name: { type: "string", nullable: true },
            ikNummer: { type: "string", nullable: true },
            logoUrl: { type: "string", nullable: true },
            strasseHausnummer: { type: "string", nullable: true },
            plzOrt: { type: "string", nullable: true },
            telefon: { type: "string", nullable: true },
            email: { type: "string", nullable: true },
            datenschutzbeauftragterName: { type: "string", nullable: true },
            datenschutzbeauftragterEmail: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as {
          name?: string | null;
          ikNummer?: string | null;
          logoUrl?: string | null;
          strasseHausnummer?: string | null;
          plzOrt?: string | null;
          telefon?: string | null;
          email?: string | null;
          datenschutzbeauftragterName?: string | null;
          datenschutzbeauftragterEmail?: string | null;
        };

        // Update name and ikNummer on the tenants table if provided
        const tenantUpdates: Record<string, unknown> = {};
        if (body.name !== undefined) tenantUpdates.name = body.name;
        if (body.ikNummer !== undefined) tenantUpdates.ikNummer = body.ikNummer;
        if (Object.keys(tenantUpdates).length > 0) {
          await db.update(tenants).set(tenantUpdates).where(eq(tenants.id, tenantId));
        }

        const { name: _name, ikNummer: _ikNummer, ...configBody } = body;

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ ...configBody, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, ...configBody });
        }

        const [updated] = await db
          .select()
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        return reply.send(updated);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // GET /api/v1/settings/tenant/leistungskomplexe — full catalog with isAktiviert flag
  fastify.get(
    "/api/v1/settings/tenant/leistungskomplexe",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const [tenant] = await db
          .select({ bundesland: tenants.bundesland })
          .from(tenants)
          .where(eq(tenants.id, tenantId));

        if (!tenant)
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Tenant not found" } });

        const [config] = await db
          .select({
            aktivierteLkIds: tenantConfig.aktivierteLkIds,
            leistungsgrundlagen: tenantConfig.leistungsgrundlagen,
          })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        const aktivierte = config?.aktivierteLkIds ?? [];
        const grundlagen = config?.leistungsgrundlagen ?? ["sgb_xi", "sgb_v"];

        const catalog = await db
          .select()
          .from(leistungskomplexe)
          .where(eq(leistungskomplexe.bundesland, tenant.bundesland));

        let result = catalog.map((lk) => ({
          ...lk,
          isAktiviert: aktivierte.includes(lk.id),
        }));

        if (grundlagen.includes("privat")) {
          const privatleistungenList = await db
            .select()
            .from(privatleistungen)
            .where(eq(privatleistungen.tenantId, tenantId));
          result = result.concat(
            privatleistungenList.map((pl) => ({
              id: pl.id,
              lkNumber: null,
              name: pl.name,
              description: pl.description,
              sgbType: "privat" as const,
              isAktiviert: pl.isAktiviert,
              basePriceCents: pl.basePriceCents,
              unitType: pl.unitType,
              timeMinutes: pl.timeMinutes,
              isPrivat: true,
            }))
          );
        }

        return reply.send(result);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // PATCH /api/v1/settings/tenant/leistungskomplexe — save activated IDs
  fastify.patch(
    "/api/v1/settings/tenant/leistungskomplexe",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["aktivierteLkIds"],
          properties: {
            aktivierteLkIds: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { aktivierteLkIds } = request.body as { aktivierteLkIds: string[] };

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ aktivierteLkIds, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, aktivierteLkIds });
        }

        return reply.send({ aktivierteLkIds });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/logo — upload tenant logo (multipart/form-data)
  fastify.post(
    "/api/v1/settings/tenant/logo",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const data = await request.file();
        if (!data) {
          return reply
            .code(400)
            .send({ error: { code: "BAD_REQUEST", message: "No file uploaded" } });
        }

        const allowedTypes = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
        if (!allowedTypes.includes(data.mimetype)) {
          return reply.code(400).send({
            error: {
              code: "BAD_REQUEST",
              message: "Only PNG, JPEG, SVG, or WebP images are allowed",
            },
          });
        }

        const chunks: Buffer[] = [];
        for await (const chunk of data.file) {
          chunks.push(chunk as Buffer);
        }
        const buffer = Buffer.concat(chunks);

        if (buffer.length > 2 * 1024 * 1024) {
          return reply.code(413).send({
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "File size exceeds maximum 2MB limit",
            },
          });
        }

        const fileExtension = data.filename.split(".").pop()?.toLowerCase() ?? "jpg";
        const key = `tenant-logos/${tenantId}/logo.${Date.now()}.${fileExtension}`;

        await uploadFile(key, buffer, data.mimetype);
        const logoUrl = await getPresignedUrl(key, 31536000);

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ logoUrl, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, logoUrl });
        }

        return reply.send({ logoUrl });
      } catch (err) {
        console.error("Error uploading logo:", err);
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Hochladen des Logos" } });
      }
    }
  );

  // GET /api/v1/settings/tenant/punktwerte — historical point values for the tenant
  fastify.get(
    "/api/v1/settings/tenant/punktwerte",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const rows = await db
          .select()
          .from(pflegedienstPunktwerte)
          .where(eq(pflegedienstPunktwerte.tenantId, tenantId))
          .orderBy(desc(pflegedienstPunktwerte.gueltigAb));
        return reply.send({ data: rows });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden der Punktwerte" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/punktwerte — create new point value, auto-close previous period
  fastify.post(
    "/api/v1/settings/tenant/punktwerte",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["bundesland", "sgbTyp", "punktwertCentX10000", "gueltigAb"],
          properties: {
            bundesland: { type: "string" },
            sgbTyp: { type: "string", enum: ["XI", "V"] },
            punktwertCentX10000: { type: "integer", minimum: 0 },
            gueltigAb: { type: "string", format: "date" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { bundesland, sgbTyp, punktwertCentX10000, gueltigAb } = request.body as {
          bundesland: string;
          sgbTyp: "XI" | "V";
          punktwertCentX10000: number;
          gueltigAb: string;
        };

        const gueltigAbDate = new Date(gueltigAb);
        if (Number.isNaN(gueltigAbDate.getTime())) {
          return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "Invalid date" } });
        }

        const result = await db.transaction(async (tx) => {
          const [currentEntry] = await tx
            .select()
            .from(pflegedienstPunktwerte)
            .where(
              and(
                eq(pflegedienstPunktwerte.tenantId, tenantId),
                eq(pflegedienstPunktwerte.bundesland, bundesland),
                eq(pflegedienstPunktwerte.sgbTyp, sgbTyp),
                isNull(pflegedienstPunktwerte.gueltigBis)
              )
            )
            .limit(1);

          if (currentEntry) {
            const prevGueltigBis = new Date(gueltigAbDate);
            prevGueltigBis.setDate(prevGueltigBis.getDate() - 1);
            await tx
              .update(pflegedienstPunktwerte)
              .set({ gueltigBis: prevGueltigBis.toISOString().split("T")[0] })
              .where(eq(pflegedienstPunktwerte.id, currentEntry.id));
          }

          const [newEntry] = await tx
            .insert(pflegedienstPunktwerte)
            .values({ tenantId, bundesland, sgbTyp, punktwertCentX10000, gueltigAb })
            .returning();

          return newEntry;
        });

        return reply.code(201).send(result);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/punktwerte/:id — delete entry, reopen previous period
  fastify.delete(
    "/api/v1/settings/tenant/punktwerte/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        await db.transaction(async (tx) => {
          const [entry] = await tx
            .select()
            .from(pflegedienstPunktwerte)
            .where(
              and(eq(pflegedienstPunktwerte.id, id), eq(pflegedienstPunktwerte.tenantId, tenantId))
            );

          if (!entry) {
            return reply
              .code(404)
              .send({ error: { code: "NOT_FOUND", message: "Eintrag nicht gefunden" } });
          }

          const gueltigAbDate = new Date(entry.gueltigAb);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (gueltigAbDate < today) {
            const [successor] = await tx
              .select()
              .from(pflegedienstPunktwerte)
              .where(
                and(
                  eq(pflegedienstPunktwerte.tenantId, tenantId),
                  eq(pflegedienstPunktwerte.bundesland, entry.bundesland),
                  eq(pflegedienstPunktwerte.sgbTyp, entry.sgbTyp),
                  eq(pflegedienstPunktwerte.gueltigAb, entry.gueltigBis!)
                )
              )
              .limit(1);

            if (successor) {
              return reply.code(400).send({
                error: {
                  code: "BAD_REQUEST",
                  message: "Vergangenen Eintrag mit Nachfolger kann nicht gelöscht werden",
                },
              });
            }
          }

          await tx.delete(pflegedienstPunktwerte).where(eq(pflegedienstPunktwerte.id, id));

          const [previousEntry] = await tx
            .select()
            .from(pflegedienstPunktwerte)
            .where(
              and(
                eq(pflegedienstPunktwerte.tenantId, tenantId),
                eq(pflegedienstPunktwerte.bundesland, entry.bundesland),
                eq(pflegedienstPunktwerte.sgbTyp, entry.sgbTyp),
                eq(pflegedienstPunktwerte.gueltigBis, entry.gueltigAb)
              )
            )
            .orderBy(desc(pflegedienstPunktwerte.gueltigAb))
            .limit(1);

          if (previousEntry) {
            await tx
              .update(pflegedienstPunktwerte)
              .set({ gueltigBis: null })
              .where(eq(pflegedienstPunktwerte.id, previousEntry.id));
          }
        });

        return reply.code(204).send(null);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" } });
      }
    }
  );
}
