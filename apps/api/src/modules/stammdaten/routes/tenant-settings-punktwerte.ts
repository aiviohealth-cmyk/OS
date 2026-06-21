import { and, db, eq, leistungskomplexe, pflegedienstPunktwerte } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { sql } from "@aivio/db";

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
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Laden" },
        });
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
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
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
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Punktwert nicht gefunden" },
          });
        }

        await db
          .delete(pflegedienstPunktwerte)
          .where(
            and(eq(pflegedienstPunktwerte.id, id), eq(pflegedienstPunktwerte.tenantId, tenantId))
          );

        return reply.code(204).send();
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" },
        });
      }
    }
  );

  // GET /api/v1/leistungskatalog/{sgbTyp}/impact-preview - Calculate impact of new punktwert on service prices
  fastify.get(
    "/api/v1/leistungskatalog/:sgbTyp/impact-preview",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Calculate price impact of a new punktwert on all services",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          required: ["sgbTyp"],
          properties: {
            sgbTyp: { type: "string", enum: ["XI", "V"] },
          },
        },
        querystring: {
          type: "object",
          required: ["punktwert", "gueltigAb"],
          properties: {
            punktwert: {
              type: "number",
              description: "New punktwert in cents x10000 (e.g., 3520 for 0.352 EUR)",
            },
            gueltigAb: {
              type: "string",
              format: "date",
              description: "Validity date (ISO format)",
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { sgbTyp } = request.params as { sgbTyp: "XI" | "V" };
        const { punktwert, gueltigAb } = request.query as { punktwert: number; gueltigAb: string };

        if (!punktwert || !gueltigAb) {
          return reply.code(400).send({
            error: { code: "MISSING_PARAMS", message: "punktwert and gueltigAb are required" },
          });
        }

        const tenantId = (request.user as any).tenantId;
        const bundesland = (request.user as any).bundesland || "NRW";

        // Get all leistungskomplexe for this SGB type and bundesland
        const whereConditions: any[] = [
          eq(leistungskomplexe.bundesland, bundesland),
          eq(leistungskomplexe.sgbType, sgbTyp),
          sql`${leistungskomplexe.validUntil} IS NULL OR ${leistungskomplexe.validUntil} >= CURRENT_DATE`,
        ];

        const leistungskomplexeList = await db
          .select()
          .from(leistungskomplexe)
          .where(and(...whereConditions))
          .orderBy(leistungskomplexe.lkNumber);

        // Calculate impact for each leistungskomplex
        // Note: Using timeMinutes as "punkte" for the calculation
        // neuerPreis = punkte (timeMinutes) × neuerPunktwert
        const impactData = leistungskomplexeList.map((lk) => {
          const currentPriceCents = lk.basePriceCents;
          // New price = punkte (timeMinutes) * newPunktwert (rounded to 2 decimals)
          // punktwert is in cents x10000, so we divide by 100 to get cents
          const newPriceCents = Math.round(lk.timeMinutes * punktwert) / 100;
          const deltaCents = newPriceCents - currentPriceCents;
          const deltaPercent = currentPriceCents > 0 ? (deltaCents / currentPriceCents) * 100 : 0;

          return {
            id: lk.id,
            name: lk.name,
            kuerzel: lk.lkNumber,
            punkte: lk.timeMinutes,
            aktuellerPreis: currentPriceCents,
            neuerPreis: newPriceCents,
            deltaAbs: deltaCents,
            deltaProzent: deltaPercent,
          };
        });

        return reply.code(200).send({
          data: impactData,
          meta: {
            sgbTyp,
            punktwert,
            gueltigAb,
            count: impactData.length,
          },
        });
      } catch (error: any) {
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Failed to calculate impact",
          },
        });
      }
    }
  );
}
