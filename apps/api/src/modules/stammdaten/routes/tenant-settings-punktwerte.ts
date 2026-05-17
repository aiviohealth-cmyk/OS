import type { FastifyRequest, FastifyReply } from "fastify";
import { db, pflegedienstPunktwerte, eq, and } from "@aivio/db";

export async function registerPunktwertRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/punktwerte
  fastify.get(
    "/api/v1/settings/tenant/punktwerte",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const rows = await db
          .select()
          .from(pflegedienstPunktwerte)
          .where(eq(pflegedienstPunktwerte.tenantId, tenantId));

        return reply.send(rows);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/punktwerte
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
        const body = request.body as {
          bundesland: string;
          sgbTyp: "XI" | "V";
          punktwertCentX10000: number;
          gueltigAb: string;
        };

        const id = crypto.randomUUID();

        const row = {
          id,
          tenantId,
          bundesland: body.bundesland,
          sgbTyp: body.sgbTyp,
          punktwertCentX10000: body.punktwertCentX10000,
          gueltigAb: body.gueltigAb,
          gueltigBis: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await db.insert(pflegedienstPunktwerte).values(row);

        return reply.code(201).send(row);
      } catch (err: any) {
        if (err?.code === "23505") {
          return reply.code(409).send({
            error: {
              code: "CONFLICT",
              message: "Punktwert für diesen Zeitraum existiert bereits",
            },
          });
        }
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/punktwerte/:id
  fastify.delete(
    "/api/v1/settings/tenant/punktwerte/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const [existing] = await db
          .select()
          .from(pflegedienstPunktwerte)
          .where(
            and(eq(pflegedienstPunktwerte.id, id), eq(pflegedienstPunktwerte.tenantId, tenantId))
          );

        if (!existing) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Punktwert nicht gefunden" } });
        }

        await db
          .delete(pflegedienstPunktwerte)
          .where(
            and(eq(pflegedienstPunktwerte.id, id), eq(pflegedienstPunktwerte.tenantId, tenantId))
          );

        return reply.code(204).send();
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" } });
      }
    }
  );
}
