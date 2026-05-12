import type { FastifyRequest, FastifyReply } from "fastify";
import { db, tenantConfig, eq } from "@aivio/db";

export async function registerLeistungsgrundlagenRoutes(fastify: any) {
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
                enum: ["sgb_xi", "sgb_v", "privat"],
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
          leistungsgrundlagen: Array<"sgb_xi" | "sgb_v" | "privat">;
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
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );
}
