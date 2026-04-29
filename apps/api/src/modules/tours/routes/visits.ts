// @ts-nocheck
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { checkEventsService } from "../services/check-events.js";
import { broadcast } from "../services/sse-broker.js";

const checkEventSchema = z.object({
  clientTimestamp: z.string().datetime().optional(),
  gpsLat: z.number().optional(),
  gpsLng: z.number().optional(),
  deviceId: z.string().optional(),
});

export async function visitsRoutes(fastify: FastifyInstance) {
  // POST /v1/visits/:id/checkin
  fastify.post<{ Params: { id: string }; Body: z.infer<typeof checkEventSchema> }>(
    "/v1/visits/:id/checkin",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Check in at a visit (records GPS + timestamp)",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            clientTimestamp: { type: "string", format: "date-time" },
            gpsLat: { type: "number" },
            gpsLng: { type: "number" },
            deviceId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = checkEventSchema.parse(request.body);
        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId: request.params.id,
          type: "check_in",
          clientTimestamp: data.clientTimestamp ? new Date(data.clientTimestamp) : new Date(),
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        });

        broadcast(tenantId, {
          type: "visit:checkin",
          data: { visitId: request.params.id, checkEvent: event },
        });

        return reply.status(201).send(event);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/visits/:id/checkout
  fastify.post<{ Params: { id: string }; Body: z.infer<typeof checkEventSchema> }>(
    "/v1/visits/:id/checkout",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Check out from a visit (records GPS + timestamp)",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            clientTimestamp: { type: "string", format: "date-time" },
            gpsLat: { type: "number" },
            gpsLng: { type: "number" },
            deviceId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = checkEventSchema.parse(request.body);
        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId: request.params.id,
          type: "check_out",
          clientTimestamp: data.clientTimestamp ? new Date(data.clientTimestamp) : new Date(),
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        });

        broadcast(tenantId, {
          type: "visit:checkout",
          data: { visitId: request.params.id, checkEvent: event },
        });

        return reply.status(201).send(event);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
