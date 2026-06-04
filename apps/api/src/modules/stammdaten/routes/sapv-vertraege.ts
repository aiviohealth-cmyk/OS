import type { FastifyRequest, FastifyReply } from "fastify";
import { db, sapvVertraege, eq, and } from "@aivio/db";

export async function registerSapvVertraegeRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/sapv-vertraege
  fastify.get(
    "/api/v1/settings/tenant/sapv-vertraege",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const rows = await db
          .select()
          .from(sapvVertraege)
          .where(eq(sapvVertraege.tenantId, tenantId));
        return reply.send(rows);
      } catch {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/sapv-vertraege
  fastify.post(
    "/api/v1/settings/tenant/sapv-vertraege",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["kv_region", "valid_from"],
          properties: {
            kv_region: { type: "string" },
            vertragsnummer: { type: "string" },
            valid_from: { type: "string", format: "date" },
            valid_until: { type: "string", format: "date" },
            tagessatz_cents: { type: "integer" },
            notes: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as {
          kv_region: string;
          vertragsnummer?: string;
          valid_from: string;
          valid_until?: string;
          tagessatz_cents?: number;
          notes?: string;
        };
        const [row] = await db
          .insert(sapvVertraege)
          .values({
            tenantId,
            kvRegion: body.kv_region,
            vertragsnummer: body.vertragsnummer,
            validFrom: body.valid_from,
            validUntil: body.valid_until ?? null,
            tagessatzCents: body.tagessatz_cents ?? null,
            notes: body.notes ?? null,
          })
          .returning();
        return reply.code(201).send(row);
      } catch (err: any) {
        if (err?.code === "23505") {
          return reply.code(409).send({
            error: {
              code: "CONFLICT",
              message: "Vertrag existiert bereits für diese KV-Region und Datum",
            },
          });
        }
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Erstellen" } });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/sapv-vertraege/:id
  fastify.delete(
    "/api/v1/settings/tenant/sapv-vertraege/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const deleted = await db
          .delete(sapvVertraege)
          .where(and(eq(sapvVertraege.id, id), eq(sapvVertraege.tenantId, tenantId)))
          .returning({ id: sapvVertraege.id });
        if (deleted.length === 0) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Vertrag nicht gefunden" } });
        }
        return reply.code(204).send();
      } catch {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" } });
      }
    }
  );
}
