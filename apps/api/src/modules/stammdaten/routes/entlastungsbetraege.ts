import type { FastifyRequest, FastifyReply } from "fastify";
import { db, patientEntlastungsbetraege, eq, and, sql } from "@aivio/db";

export async function registerEntlastungsbetraegeRoutes(fastify: any) {
  // GET /api/v1/patients/:patientId/entlastungsbetraege?year=YYYY
  fastify.get(
    "/api/v1/patients/:patientId/entlastungsbetraege",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["patientId"],
          properties: { patientId: { type: "string" } },
        },
        querystring: { type: "object", properties: { year: { type: "integer" } } },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { year } = request.query as { year?: number };

        const conditions = [
          eq(patientEntlastungsbetraege.tenantId, tenantId),
          eq(patientEntlastungsbetraege.patientId, patientId),
        ];

        if (year) {
          conditions.push(
            sql`EXTRACT(YEAR FROM ${patientEntlastungsbetraege.budgetMonth}) = ${year}`
          );
        }

        const rows = await db
          .select()
          .from(patientEntlastungsbetraege)
          .where(and(...conditions));

        return reply.send(rows);
      } catch {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // POST /api/v1/patients/:patientId/entlastungsbetraege
  fastify.post(
    "/api/v1/patients/:patientId/entlastungsbetraege",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["patientId"],
          properties: { patientId: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["pflegevertrag_id", "budget_month"],
          properties: {
            pflegevertrag_id: { type: "string" },
            budget_month: { type: "string", format: "date" },
            entitlement_cents: { type: "integer" },
            used_cents: { type: "integer" },
            approved_provider: { type: "boolean" },
            notes: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = request.body as {
          pflegevertrag_id: string;
          budget_month: string;
          entitlement_cents?: number;
          used_cents?: number;
          approved_provider?: boolean;
          notes?: string;
        };
        const [row] = await db
          .insert(patientEntlastungsbetraege)
          .values({
            tenantId,
            patientId,
            pflegevertragId: body.pflegevertrag_id,
            budgetMonth: body.budget_month,
            entitlementCents: body.entitlement_cents ?? 12500,
            usedCents: body.used_cents ?? 0,
            approvedProvider: body.approved_provider ?? false,
            notes: body.notes ?? null,
          })
          .returning();
        return reply.code(201).send(row);
      } catch (err: any) {
        if (err?.code === "23505") {
          return reply.code(409).send({
            error: { code: "CONFLICT", message: "Budget für diesen Monat existiert bereits" },
          });
        }
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Erstellen" } });
      }
    }
  );
}
