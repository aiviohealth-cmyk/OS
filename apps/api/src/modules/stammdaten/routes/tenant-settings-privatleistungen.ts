import { and, db, eq, privatleistungen } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerPrivatleistungenRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/privatleistungen
  fastify.get(
    "/api/v1/settings/tenant/privatleistungen",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const rows = await db
          .select()
          .from(privatleistungen)
          .where(and(eq(privatleistungen.tenantId, tenantId)));

        return reply.send(rows);
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Laden" },
        });
      }
    }
  );

  // POST /api/v1/settings/tenant/privatleistungen
  fastify.post(
    "/api/v1/settings/tenant/privatleistungen",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["name", "basePriceCents"],
          properties: {
            name: { type: "string", maxLength: 255 },
            description: { type: "string" },
            unitType: {
              type: "string",
              enum: ["einsatz", "stunde", "km"],
              default: "einsatz",
            },
            basePriceCents: { type: "number", minimum: 0 },
            timeMinutes: { type: "number", minimum: 1 },
            isAktiviert: { type: "boolean", default: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as {
          name: string;
          description?: string;
          unitType?: "einsatz" | "stunde" | "km";
          basePriceCents: number;
          timeMinutes?: number;
          isAktiviert?: boolean;
        };

        const id = crypto.randomUUID();

        const row = {
          id,
          tenantId,
          name: body.name,
          description: body.description,
          unitType: body.unitType ?? "einsatz",
          basePriceCents: body.basePriceCents,
          timeMinutes: body.timeMinutes,
          isAktiviert: body.isAktiviert ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await db.insert(privatleistungen).values(row);

        return reply.code(201).send(row);
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );

  // PUT /api/v1/settings/tenant/privatleistungen/:id
  fastify.put(
    "/api/v1/settings/tenant/privatleistungen/:id",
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
        body: {
          type: "object",
          required: ["name", "basePriceCents"],
          properties: {
            name: { type: "string", maxLength: 255 },
            description: { type: "string" },
            unitType: {
              type: "string",
              enum: ["einsatz", "stunde", "km"],
              default: "einsatz",
            },
            basePriceCents: { type: "number", minimum: 0 },
            timeMinutes: { type: "number", minimum: 1 },
            isAktiviert: { type: "boolean", default: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = request.body as {
          name: string;
          description?: string;
          unitType?: "einsatz" | "stunde" | "km";
          basePriceCents: number;
          timeMinutes?: number;
          isAktiviert?: boolean;
        };

        const [existing] = await db
          .select()
          .from(privatleistungen)
          .where(and(eq(privatleistungen.id, id), eq(privatleistungen.tenantId, tenantId)));

        if (!existing) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Privatleistung nicht gefunden",
            },
          });
        }

        const updated = {
          name: body.name,
          description: body.description,
          unitType: body.unitType ?? "einsatz",
          basePriceCents: body.basePriceCents,
          timeMinutes: body.timeMinutes,
          isAktiviert: body.isAktiviert ?? true,
          updatedAt: new Date(),
        };

        await db
          .update(privatleistungen)
          .set(updated)
          .where(and(eq(privatleistungen.id, id), eq(privatleistungen.tenantId, tenantId)));

        return reply.send({ ...existing, ...updated });
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/privatleistungen/:id
  fastify.delete(
    "/api/v1/settings/tenant/privatleistungen/:id",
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
          .from(privatleistungen)
          .where(and(eq(privatleistungen.id, id), eq(privatleistungen.tenantId, tenantId)));

        if (!existing) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Privatleistung nicht gefunden",
            },
          });
        }

        await db
          .delete(privatleistungen)
          .where(and(eq(privatleistungen.id, id), eq(privatleistungen.tenantId, tenantId)));

        return reply.code(204).send();
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" },
        });
      }
    }
  );
}
