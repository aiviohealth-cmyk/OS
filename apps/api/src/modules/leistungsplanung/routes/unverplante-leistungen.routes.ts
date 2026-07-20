import { and, db, eq, leistungsplanungen } from "@orai/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { LiveBudgetService } from "../services/LiveBudgetService.js";
import {
  type CreateUnverplanteLeistungInput,
  UnverplanteLeistungenService,
} from "../services/UnverplanteLeistungenService.js";

async function verifyPlanOwnership(
  tenantId: string,
  patientId: string,
  planId: string
): Promise<boolean> {
  const [plan] = await db
    .select({ id: leistungsplanungen.id })
    .from(leistungsplanungen)
    .where(
      and(
        eq(leistungsplanungen.id, planId),
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, tenantId)
      )
    )
    .limit(1);
  return !!plan;
}

const addSchema = z.object({
  leistungskomplexId: z.string().uuid().optional(),
  privatleistungId: z.string().uuid().optional(),
  sourceType: z.enum(["catalog", "hkp_verordnung", "manual", "privat"]).default("catalog"),
  sourceId: z.string().optional(),
  description: z.string().min(1).optional(),
  unitType: z.enum(["einsatz", "stunde", "monat", "einheit"]).default("einsatz"),
  basePriceCents: z.number().int().nonnegative().optional(),
  timeMinutes: z.number().int().positive().optional(),
  sgbType: z.enum(["XI", "V", "privat"]).optional(),
  budgetArt: z
    .enum([
      "sachleistung",
      "entlastungsbetrag",
      "behandlungspflege",
      "verhinderungspflege",
      "privat",
    ])
    .optional(),
});

export async function unverplanteLeistungenRoutes(fastify: FastifyInstance) {
  // GET /v1/patients/:patientId/leistungsplanung/:planId/unverplante
  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/unverplante",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, planId } = request.params as {
        patientId: string;
        planId: string;
      };
      if (!(await verifyPlanOwnership(tenantId, patientId, planId))) {
        return reply.status(404).send({ error: "Plan not found" });
      }
      const svc = new UnverplanteLeistungenService(tenantId);
      return reply.send(await svc.list(planId));
    }
  );

  // POST /v1/patients/:patientId/leistungsplanung/:planId/unverplante
  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/unverplante",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, planId } = request.params as {
          patientId: string;
          planId: string;
        };
        if (!(await verifyPlanOwnership(tenantId, patientId, planId))) {
          return reply.status(404).send({ error: "Plan not found" });
        }
        const body = addSchema.parse(request.body);
        const svc = new UnverplanteLeistungenService(tenantId);
        const result = await svc.addFromCatalog({
          ...body,
          leistungsplanungId: planId,
          description: body.description ?? "",
        } as CreateUnverplanteLeistungInput);
        return reply.status(201).send(result);
      } catch {
        return reply.status(400).send({ error: "Invalid input" });
      }
    }
  );

  // DELETE /v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id
  fastify.delete(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, planId, id } = request.params as {
          patientId: string;
          planId: string;
          id: string;
        };
        if (!(await verifyPlanOwnership(tenantId, patientId, planId))) {
          return reply.status(404).send({ error: "Plan not found" });
        }
        const svc = new UnverplanteLeistungenService(tenantId);
        const deleted = await svc.remove(id);
        return reply.send(deleted);
      } catch {
        return reply.status(404).send({ error: "Not found" });
      }
    }
  );

  // PATCH /v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id/reorder
  fastify.patch(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id/reorder",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, planId, id } = request.params as {
          patientId: string;
          planId: string;
          id: string;
        };
        if (!(await verifyPlanOwnership(tenantId, patientId, planId))) {
          return reply.status(404).send({ error: "Plan not found" });
        }
        const { sortOrder } = z
          .object({ sortOrder: z.number().int().nonnegative() })
          .parse(request.body);
        const svc = new UnverplanteLeistungenService(tenantId);
        return reply.send(await svc.reorder(id, sortOrder));
      } catch {
        return reply.status(400).send({ error: "Invalid input" });
      }
    }
  );

  // GET /v1/patients/:patientId/leistungsplanung/:planId/budget-live
  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung/:planId/budget-live",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, planId } = request.params as {
        patientId: string;
        planId: string;
      };
      if (!(await verifyPlanOwnership(tenantId, patientId, planId))) {
        return reply.status(404).send({ error: "Plan not found" });
      }
      const svc = new LiveBudgetService(tenantId);
      return reply.send(await svc.calculate(patientId, planId));
    }
  );
}
