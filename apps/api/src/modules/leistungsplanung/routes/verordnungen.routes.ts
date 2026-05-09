import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { TenantId } from "@aivio/db";
import { VerordnungenService } from "../services/VerordnungenService.js";
import { VerordnungQrParser } from "../services/VerordnungQrParser.js";
import {
  ParseQrSchema,
  CreateVerordnungSchema,
  UpdateVerordnungSchema,
} from "../schemas/verordnung.schema.js";

export async function registerVerordnungenRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };
  const parser = new VerordnungQrParser();

  // POST /v1/leistungsplanung/verordnungen/parse-qr
  // Parses QR payload — does NOT write to DB (DSGVO)
  fastify.post(
    "/api/v1/leistungsplanung/verordnungen/parse-qr",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = ParseQrSchema.parse(request.body);
      try {
        const parsed = parser.parse(body.qrPayload);
        return reply.code(200).send({ data: parsed });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Parse failed";
        return reply
          .code(422)
          .send({ error: { code: "QR_PARSE_ERROR", message: msg } });
      }
    },
  );

  // GET /v1/leistungsplanung/patients/:patientId/verordnungen
  fastify.get(
    "/api/v1/leistungsplanung/patients/:patientId/verordnungen",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { patientId } = request.params as { patientId: string };
      const svc = new VerordnungenService(tenantId);
      const list = await svc.listByPatient(patientId);
      return reply.code(200).send({ data: list });
    },
  );

  // POST /v1/leistungsplanung/patients/:patientId/verordnungen
  fastify.post(
    "/api/v1/leistungsplanung/patients/:patientId/verordnungen",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { patientId } = request.params as { patientId: string };
      const body = CreateVerordnungSchema.parse(request.body);
      const svc = new VerordnungenService(tenantId);
      try {
        const v = await svc.create(patientId, body);
        return reply.code(201).send({ data: v });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Create failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 400;
        return reply
          .code(code)
          .send({ error: { code: "CREATE_VERORDNUNG_ERROR", message: msg } });
      }
    },
  );

  // GET /v1/leistungsplanung/verordnungen/:id
  fastify.get(
    "/api/v1/leistungsplanung/verordnungen/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const svc = new VerordnungenService(tenantId);
      const v = await svc.findById(id);
      if (!v)
        return reply
          .code(404)
          .send({
            error: { code: "NOT_FOUND", message: "Verordnung not found" },
          });
      return reply.code(200).send({ data: v });
    },
  );

  // PATCH /v1/leistungsplanung/verordnungen/:id
  fastify.patch(
    "/api/v1/leistungsplanung/verordnungen/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const body = UpdateVerordnungSchema.parse(request.body);
      const svc = new VerordnungenService(tenantId);
      try {
        const v = await svc.update(id, body);
        return reply.code(200).send({ data: v });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Update failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 400;
        return reply
          .code(code)
          .send({ error: { code: "UPDATE_VERORDNUNG_ERROR", message: msg } });
      }
    },
  );

  // POST /v1/leistungsplanung/verordnungen/:id/link-plan/:planId
  fastify.post(
    "/api/v1/leistungsplanung/verordnungen/:id/link-plan/:planId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id, planId } = request.params as { id: string; planId: string };
      const svc = new VerordnungenService(tenantId);
      try {
        const v = await svc.linkToPlan(id, planId);
        return reply.code(200).send({ data: v });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Link failed";
        const code = msg.includes("NOT_FOUND") ? 404 : 400;
        return reply
          .code(code)
          .send({ error: { code: "LINK_PLAN_ERROR", message: msg } });
      }
    },
  );
}
