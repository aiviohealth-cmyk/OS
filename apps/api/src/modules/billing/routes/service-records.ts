// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { serviceRecordService } from "../services/service-records.js";

const createServiceRecordSchema = z.object({
  patientId: z.string().uuid(),
  staffId: z.string().uuid(),
  lkId: z.string().uuid(),
  visitId: z.string().uuid().optional(),
  performedAt: z.string().datetime(),
  quantity: z.number().int().positive().default(1),
});

const confirmServiceRecordSchema = z.object({
  confirmedByStaffId: z.string().uuid(),
});

export async function serviceRecordsRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/service-records
  fastify.post<{ Body: z.infer<typeof createServiceRecordSchema> }>(
    "/v1/billing/service-records",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new service record (Leistungsnachweis)",
        tags: ["Billing"],
        body: {
          type: "object",
          properties: {
            patientId: { type: "string", format: "uuid" },
            staffId: { type: "string", format: "uuid" },
            lkId: { type: "string", format: "uuid" },
            visitId: { type: "string", format: "uuid" },
            performedAt: { type: "string", format: "date-time" },
            quantity: { type: "number", default: 1 },
          },
          required: ["patientId", "staffId", "lkId", "performedAt"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const data = createServiceRecordSchema.parse(request.body);
        const record = await serviceRecordService.createServiceRecord(
          tenantId,
          {
            ...data,
            performedAt: new Date(data.performedAt),
            status: "draft",
          },
        );
        return reply.status(201).send(record);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/billing/service-records
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/billing/service-records",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List service records with filters",
        tags: ["Billing"],
        querystring: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            staffId: { type: "string" },
            status: {
              type: "string",
              enum: ["draft", "confirmed", "billed", "cancelled"],
            },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const records = await serviceRecordService.listServiceRecords(tenantId, {
        patientId: request.query.patientId,
        staffId: request.query.staffId,
        status: request.query.status,
        limit: request.query.limit
          ? Number.parseInt(request.query.limit, 10)
          : 100,
        offset: request.query.offset
          ? Number.parseInt(request.query.offset, 10)
          : 0,
      });

      return reply.send(records);
    },
  );

  // GET /v1/billing/service-records/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/service-records/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a specific service record",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const record = await serviceRecordService.getServiceRecord(
        tenantId,
        request.params.id,
      );

      if (!record) {
        return reply.status(404).send({ error: "Service record not found" });
      }

      return reply.send(record);
    },
  );

  // PATCH /v1/billing/service-records/:id/confirm
  fastify.patch<{
    Params: { id: string };
    Body: z.infer<typeof confirmServiceRecordSchema>;
  }>(
    "/v1/billing/service-records/:id/confirm",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Confirm a service record (mark as confirmed by staff)",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
        },
        body: {
          type: "object",
          properties: {
            confirmedByStaffId: { type: "string", format: "uuid" },
          },
          required: ["confirmedByStaffId"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const { confirmedByStaffId } = confirmServiceRecordSchema.parse(
          request.body,
        );
        const record = await serviceRecordService.confirmServiceRecord(
          tenantId,
          request.params.id,
          confirmedByStaffId,
        );
        return reply.send(record);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Service record not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/billing/service-records/:id
  fastify.delete<{ Params: { id: string } }>(
    "/v1/billing/service-records/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Cancel a service record",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      try {
        const record = await serviceRecordService.cancelServiceRecord(
          tenantId,
          request.params.id,
        );
        return reply.send(record);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Service record not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );
}
