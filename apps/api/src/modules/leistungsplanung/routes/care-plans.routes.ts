import type { TenantId } from "@orai/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import {
  ApprovePlanSchema,
  CreateCarePlanItemSchema,
  CreateCarePlanSchema,
  RevokePlanSchema,
  UpdateCarePlanItemSchema,
  UpdateCarePlanSchema,
} from "../schemas/care-plan.schema.js";
import { EstimateSyncService } from "../services/EstimateSyncService.js";
import { LeistungsplanungService } from "../services/LeistungsplanungService.js";

function parseOrReply<T>(fn: () => T, reply: FastifyReply): T | null {
  try {
    return fn();
  } catch (err) {
    if (err instanceof ZodError) {
      reply.code(422).send({
        error: {
          code: "VALIDATION_ERROR",
          message: err.message,
          issues: err.issues,
        },
      });
      return null;
    }
    throw err;
  }
}

const APPROVE_ROLES = ["admin", "coordinator"];

function requireRole(roles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const role = (request.user as any).role;
    if (!roles.includes(role)) {
      reply.code(403).send({
        error: {
          code: "FORBIDDEN",
          message: "Insufficient role for this action",
        },
      });
    }
  };
}

export async function registerCarePlansRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  // GET /v1/leistungsplanung/patients/:patientId/plans
  fastify.get(
    "/api/v1/leistungsplanung/patients/:patientId/plans",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { patientId } = request.params as { patientId: string };
      const svc = new LeistungsplanungService(tenantId);
      const plans = await svc.listByPatient(patientId);
      return reply.code(200).send({ data: plans });
    }
  );

  // POST /v1/leistungsplanung/patients/:patientId/plans
  fastify.post(
    "/api/v1/leistungsplanung/patients/:patientId/plans",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const userId = (request.user as any).id as string;
      const { patientId } = request.params as { patientId: string };
      const rawBody = request.body as Record<string, unknown>;
      const body = parseOrReply(
        () =>
          CreateCarePlanSchema.parse({
            ...rawBody,
            patientId,
            // Accept snake_case plan_source from API clients
            planSource: rawBody["planSource"] ?? rawBody["plan_source"],
          }),
        reply
      );
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      try {
        const plan = await svc.createPlan(body, userId);
        return reply.code(201).send({ data: plan });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Create failed";
        const detail = (err as any)?.detail ?? (err as any)?.code ?? "";
        fastify.log.error({ err, tenantId, patientId, detail }, "createPlan failed");
        const code = msg.startsWith("APPROVED_PLAN_EXISTS") ? 422 : 400;
        return reply
          .code(code)
          .send({ error: { code: "CREATE_PLAN_ERROR", message: msg, detail } });
      }
    }
  );

  // GET /v1/leistungsplanung/plans/:id
  fastify.get(
    "/api/v1/leistungsplanung/plans/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const svc = new LeistungsplanungService(tenantId);
      const plan = await svc.findById(id);
      if (!plan)
        return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Plan not found" } });
      return reply.code(200).send({ data: plan });
    }
  );

  // PATCH /v1/leistungsplanung/plans/:id
  fastify.patch(
    "/api/v1/leistungsplanung/plans/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const body = parseOrReply(() => UpdateCarePlanSchema.parse(request.body), reply);
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      try {
        const plan = await svc.updatePlan(id, body);
        return reply.code(200).send({ data: plan });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Update failed";
        const code = msg.includes("NOT_FOUND") ? 404 : msg.includes("APPROVED") ? 422 : 400;
        return reply.code(code).send({ error: { code: "UPDATE_PLAN_ERROR", message: msg } });
      }
    }
  );

  // POST /v1/leistungsplanung/plans/:id/approve
  fastify.post(
    "/api/v1/leistungsplanung/plans/:id/approve",
    { onRequest: [fastify.authenticate, requireRole(APPROVE_ROLES)] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const userId = (request.user as any).id as string;
      const { id } = request.params as { id: string };
      const body = parseOrReply(() => ApprovePlanSchema.parse(request.body ?? {}), reply);
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      const syncSvc = new EstimateSyncService(tenantId);
      try {
        const plan = await svc.approvePlan(id, userId, body);
        // Trigger estimate sync async (non-blocking)
        syncSvc.onCarePlanApproved(id).catch(() => {});
        return reply.code(200).send({ data: plan });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Approve failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 422;
        return reply.code(code).send({ error: { code: "APPROVE_PLAN_ERROR", message: msg } });
      }
    }
  );

  // POST /v1/leistungsplanung/plans/:id/revoke
  fastify.post(
    "/api/v1/leistungsplanung/plans/:id/revoke",
    { onRequest: [fastify.authenticate, requireRole(APPROVE_ROLES)] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const body = parseOrReply(() => RevokePlanSchema.parse(request.body), reply);
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      try {
        const plan = await svc.revokePlan(id, body);
        return reply.code(200).send({ data: plan });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Revoke failed";
        const code = msg.includes("NOT_FOUND") ? 404 : msg.includes("BILLED") ? 422 : 400;
        return reply.code(code).send({ error: { code: "REVOKE_PLAN_ERROR", message: msg } });
      }
    }
  );

  // DELETE /v1/leistungsplanung/plans/:id
  fastify.delete(
    "/api/v1/leistungsplanung/plans/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const svc = new LeistungsplanungService(tenantId);
      try {
        await svc.deletePlan(id);
        return reply.code(204).send();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 422;
        return reply.code(code).send({ error: { code: "DELETE_PLAN_ERROR", message: msg } });
      }
    }
  );

  // POST /v1/leistungsplanung/plans/:planId/items
  fastify.post(
    "/api/v1/leistungsplanung/plans/:planId/items",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { planId } = request.params as { planId: string };
      const body = parseOrReply(() => CreateCarePlanItemSchema.parse(request.body), reply);
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      try {
        const item = await svc.addItem(planId, body);
        return reply.code(201).send({ data: item });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Add item failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 422;
        return reply.code(code).send({ error: { code: "ADD_ITEM_ERROR", message: msg } });
      }
    }
  );

  // PATCH /v1/leistungsplanung/plans/:planId/items/:itemId
  fastify.patch(
    "/api/v1/leistungsplanung/plans/:planId/items/:itemId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { planId, itemId } = request.params as {
        planId: string;
        itemId: string;
      };
      const body = parseOrReply(() => UpdateCarePlanItemSchema.parse(request.body), reply);
      if (body === null) return;
      const svc = new LeistungsplanungService(tenantId);
      try {
        const item = await svc.updateItem(planId, itemId, body);
        return reply.code(200).send({ data: item });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Update item failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 422;
        return reply.code(code).send({ error: { code: "UPDATE_ITEM_ERROR", message: msg } });
      }
    }
  );

  // DELETE /v1/leistungsplanung/plans/:planId/items/:itemId
  fastify.delete(
    "/api/v1/leistungsplanung/plans/:planId/items/:itemId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { planId, itemId } = request.params as {
        planId: string;
        itemId: string;
      };
      const svc = new LeistungsplanungService(tenantId);
      try {
        await svc.deleteItem(planId, itemId);
        return reply.code(204).send();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete item failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 422;
        return reply.code(code).send({ error: { code: "DELETE_ITEM_ERROR", message: msg } });
      }
    }
  );
}
