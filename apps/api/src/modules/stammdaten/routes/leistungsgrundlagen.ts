import { db, eq, tenantConfig } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

const LEISTUNGSGRUNDLAGEN_VALUES = [
  "sgb_xi",
  "sgb_v",
  "privat",
  "sgb_xi_45b",
  "sgb_v_sapv",
  "sgb_v_aki",
] as const;

type Leistungsgrundlage = (typeof LEISTUNGSGRUNDLAGEN_VALUES)[number];

export async function registerLeistungsgrundlagenRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/leistungsgrundlagen
  fastify.get(
    "/api/v1/settings/tenant/leistungsgrundlagen",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const [config] = await db
          .select({ leistungsgrundlagen: tenantConfig.leistungsgrundlagen })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));
        return reply.send({ leistungsgrundlagen: config?.leistungsgrundlagen ?? [] });
      } catch {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // PATCH /api/v1/settings/tenant/leistungsgrundlagen
  fastify.patch(
    "/api/v1/settings/tenant/leistungsgrundlagen",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["leistungsgrundlagen"],
          properties: {
            leistungsgrundlagen: {
              type: "array",
              items: {
                type: "string",
                enum: LEISTUNGSGRUNDLAGEN_VALUES,
              },
              minItems: 1,
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { leistungsgrundlagen } = request.body as {
          leistungsgrundlagen: Array<Leistungsgrundlage>;
        };

        // Validation already in schema, but double-check
        if (leistungsgrundlagen.length === 0) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "At least one leistungsgrundlage must be selected",
            },
          });
        }

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ leistungsgrundlagen, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, leistungsgrundlagen });
        }

        return reply.send({ leistungsgrundlagen });
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );
}
