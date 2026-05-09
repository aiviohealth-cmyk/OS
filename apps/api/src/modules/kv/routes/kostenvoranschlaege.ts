// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  leistungsplaene,
  leistungsplanPositionen,
  leistungskomplexe,
} from "@aivio/db";
import { db } from "@aivio/db";
import { and, eq, isNull } from "@aivio/db";
import { EstimatesService } from "../services/estimates.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";
import { BudgetEngine } from "../services/budget-engine.js";

const generateKvSchema = z.object({
  validFrom: z.string().date(),
  validTo: z.string().date(),
  notes: z.string().optional(),
});

const frequenzToUnitsPerPeriod: Record<string, number> = {
  taeglich: 30,
  "3x_woechentlich": 13,
  woechentlich: 4,
};

export async function kostenvoranschlaegeRoutes(fastify: FastifyInstance) {
  // POST /v1/leistungsplaene/:id/kostenvoranschlaege
  fastify.post(
    "/v1/leistungsplaene/:id/kostenvoranschlaege",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id: planId } = request.params as { id: string };

      try {
        const body = generateKvSchema.parse(request.body);

        const [plan] = await db
          .select()
          .from(leistungsplaene)
          .where(
            and(
              eq(leistungsplaene.id, planId),
              eq(leistungsplaene.tenantId, tenantId),
              isNull(leistungsplaene.deletedAt),
            ),
          );

        if (!plan)
          return reply.status(404).send({ error: "Leistungsplan not found" });
        if (plan.status !== "freigegeben") {
          return reply
            .status(400)
            .send({
              error: "Only released plans can generate a Kostenvoranschlag",
            });
        }

        const positionen = await db
          .select()
          .from(leistungsplanPositionen)
          .where(
            and(
              eq(leistungsplanPositionen.planId, planId),
              isNull(leistungsplanPositionen.deletedAt),
            ),
          );

        if (positionen.length === 0) {
          return reply.status(400).send({ error: "Plan has no positions" });
        }

        // Load LK names for descriptions
        const allLks = await db
          .select({ id: leistungskomplexe.id, name: leistungskomplexe.name })
          .from(leistungskomplexe);
        const lkMap = Object.fromEntries(allLks.map((r) => [r.id, r.name]));

        // Budget check
        const engine = new BudgetEngine();
        const budget = engine.calculateBudget(
          plan.pflegegradStufe,
          positionen.map((p) => ({
            lkId: p.lkId,
            frequenzTyp: p.frequenzTyp,
            frequenzWert: p.frequenzWert,
            priceCents: p.priceCents,
          })),
        );

        if (budget.status === "exceeded") {
          return reply.status(422).send({
            error: "Budget exceeded",
            budget,
          });
        }

        // Create KV using EstimatesService
        const svc = new EstimatesService(tenantId);
        const estimate = await svc.create(
          {
            patientId: plan.patientId,
            leistungsart: "sgb_xi_grundpflege",
            validFrom: body.validFrom,
            validTo: body.validTo,
            notes: body.notes,
            items: positionen.map((pos, i) => ({
              leistungskomplexId: pos.lkId,
              description: lkMap[pos.lkId] ?? pos.lkId,
              unit: "einsatz",
              priceCents: pos.priceCents,
              frequency:
                pos.frequenzTyp === "taeglich"
                  ? "daily"
                  : pos.frequenzTyp === "nach_bedarf"
                    ? "as_needed"
                    : "weekly",
              unitsPerPeriod:
                pos.frequenzTyp === "nach_bedarf"
                  ? pos.frequenzWert
                  : (frequenzToUnitsPerPeriod[pos.frequenzTyp] ?? 1),
              position: pos.position ?? i,
            })),
          },
          request.user.userId,
        );

        return reply.status(201).send({
          estimate,
          budget,
          warning:
            budget.status === "warning"
              ? "Budgetauslastung liegt über 90 %"
              : null,
        });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kostenvoranschlaege/:id/pdf
  fastify.get(
    "/v1/kostenvoranschlaege/:id/pdf",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };

      const estimateSvc = new EstimatesService(tenantId);
      const estimate = await estimateSvc.getWithItems(id);
      if (!estimate) return reply.status(404).send({ error: "Not found" });

      const pdfSvc = new PdfGeneratorService(tenantId);
      const buffer = await pdfSvc.generateEstimatePdf(estimate);

      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="KV-${estimate.estimateNumber}.pdf"`,
      );
      return reply.send(buffer);
    },
  );
}
