<<<<<<< HEAD
=======
// @ts-nocheck
>>>>>>> develop
import type { FastifyRequest, FastifyReply } from "fastify";
import { db, tenants, tenantConfig, leistungskomplexe, eq } from "@aivio/db";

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
        });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // PUT /api/v1/settings/tenant/config — upsert Organisationsdaten
  fastify.put(
    "/api/v1/settings/tenant/config",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          properties: {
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
          logoUrl?: string | null;
          strasseHausnummer?: string | null;
          plzOrt?: string | null;
          telefon?: string | null;
          email?: string | null;
          datenschutzbeauftragterName?: string | null;
          datenschutzbeauftragterEmail?: string | null;
        };

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
<<<<<<< HEAD
            .set({ ...body, updatedAt: new Date() } as any)
=======
            .set({ ...body, updatedAt: new Date() })
>>>>>>> develop
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, ...body });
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
          .select({ aktivierteLkIds: tenantConfig.aktivierteLkIds })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        const aktivierte = config?.aktivierteLkIds ?? [];

        const catalog = await db
          .select()
          .from(leistungskomplexe)
          .where(eq(leistungskomplexe.bundesland, tenant.bundesland));

        const result = catalog.map((lk) => ({
          ...lk,
          isAktiviert: aktivierte.includes(lk.id),
        }));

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
<<<<<<< HEAD
            .set({ aktivierteLkIds, updatedAt: new Date() } as any)
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, aktivierteLkIds } as any);
=======
            .set({ aktivierteLkIds, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, aktivierteLkIds });
>>>>>>> develop
        }

        return reply.send({ aktivierteLkIds });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );
}
