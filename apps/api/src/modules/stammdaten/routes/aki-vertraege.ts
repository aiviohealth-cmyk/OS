import type { FastifyRequest, FastifyReply } from "fastify";
import { db, akiVertraege, eq, and } from "@aivio/db";

export async function registerAkiVertraegeRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/aki-vertraege
  fastify.get(
    "/api/v1/settings/tenant/aki-vertraege",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const rows = await db
          .select()
          .from(akiVertraege)
          .where(eq(akiVertraege.tenantId, tenantId));
        return reply.send(rows);
      } catch {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/aki-vertraege
  fastify.post(
    "/api/v1/settings/tenant/aki-vertraege",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["krankenkasse_ik", "krankenkasse_name", "valid_from"],
          properties: {
            krankenkasse_ik: { type: "string" },
            krankenkasse_name: { type: "string" },
            vertragsnummer: { type: "string" },
            valid_from: { type: "string", format: "date" },
            valid_until: { type: "string", format: "date" },
            stundensatz_cents: { type: "integer" },
            notes: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as {
          krankenkasse_ik: string;
          krankenkasse_name: string;
          vertragsnummer?: string;
          valid_from: string;
          valid_until?: string;
          stundensatz_cents?: number;
          notes?: string;
        };
        const [row] = await db
          .insert(akiVertraege)
          .values({
            tenantId,
            krankenkasseIk: body.krankenkasse_ik,
            krankenkasseName: body.krankenkasse_name,
            vertragsnummer: body.vertragsnummer,
            validFrom: body.valid_from,
            validUntil: body.valid_until ?? null,
            stundensatzCents: body.stundensatz_cents ?? null,
            notes: body.notes ?? null,
          })
          .returning();
        return reply.code(201).send(row);
      } catch (err: any) {
        if (err?.code === "23505") {
          return reply.code(409).send({
            error: {
              code: "CONFLICT",
              message: "Vertrag existiert bereits für diese Krankenkasse und Datum",
            },
          });
        }
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Erstellen" } });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/aki-vertraege/:id
  fastify.delete(
    "/api/v1/settings/tenant/aki-vertraege/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const deleted = await db
          .delete(akiVertraege)
          .where(and(eq(akiVertraege.id, id), eq(akiVertraege.tenantId, tenantId)))
          .returning({ id: akiVertraege.id });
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
