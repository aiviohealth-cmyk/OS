// @ts-nocheck
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "@aivio/db";
import { visits } from "@aivio/db";
import { eq, and } from "@aivio/db";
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
        description: "Check in at a visit (records GPS + timestamp, updates visit status)",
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

      const visitId = request.params.id;

      // Verify visit belongs to this tenant
      const [visit] = await db
        .select()
        .from(visits)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

      if (!visit) {
        return reply.status(404).send({ error: "Visit not found" });
      }

      try {
        const data = checkEventSchema.parse(request.body);
        const clientTs = data.clientTimestamp ? new Date(data.clientTimestamp) : new Date();

        // Update visit: set actual_checkin_at + in_progress status
        await db
          .update(visits)
          .set({
            actualCheckinAt: clientTs,
            status: "in_progress",
            updatedAt: new Date(),
          })
          .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

        // Record GPS evidence in check_events
        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId,
          type: "check_in",
          clientTimestamp: clientTs,
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        });

        broadcast(tenantId, {
          type: "visit:checkin",
          data: { visitId, checkEvent: event },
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
        description: "Check out from a visit (records GPS + timestamp, marks visit completed)",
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

      const visitId = request.params.id;

      const [visit] = await db
        .select()
        .from(visits)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

      if (!visit) {
        return reply.status(404).send({ error: "Visit not found" });
      }

      try {
        const data = checkEventSchema.parse(request.body);
        const clientTs = data.clientTimestamp ? new Date(data.clientTimestamp) : new Date();

        // Update visit: set actual_checkout_at + completed status
        await db
          .update(visits)
          .set({
            actualCheckoutAt: clientTs,
            status: "completed",
            updatedAt: new Date(),
          })
          .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId,
          type: "check_out",
          clientTimestamp: clientTs,
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        });

        broadcast(tenantId, {
          type: "visit:checkout",
          data: { visitId, checkEvent: event },
        });

        return reply.status(201).send(event);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
