import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { EventsService } from "./service.js";

const TrackEventSchema = z.object({
  eventType: z.string().min(1).max(100),
  tenantId: z.string().optional(),
  userId: z.string().optional(),
  sessionId: z.string().max(128).optional(),
  properties: z.record(z.unknown()).optional(),
  occurredAt: z.string().datetime().optional(),
  source: z.enum(["web", "mobile", "api", "server"]).optional(),
  schemaVersion: z.string().optional(),
});

const TrackBatchSchema = z.object({
  events: z.array(TrackEventSchema).min(1).max(100),
});

const AdminListSchema = z.object({
  tenantId: z.string().optional(),
  userId: z.string().optional(),
  eventType: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(1000).default(100),
});

const FunnelSummarySchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
  tenantId: z.string().optional(),
});

export async function registerEventsRoutes(fastify: any) {
  const svc = new EventsService();

  // POST /api/v1/events — ingest a single event (no auth required, public endpoint)
  fastify.post("/api/v1/events", async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = TrackEventSchema.safeParse(request.body);
    if (!parsed.success) {
      reply.status(400).send({ error: "Invalid event payload", details: parsed.error.issues });
      return;
    }
    const ip =
      (request.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      request.ip;
    const event = await svc.track(parsed.data, ip);
    reply.status(201).send(event);
  });

  // POST /api/v1/events/batch — ingest up to 100 events at once (no auth required)
  fastify.post(
    "/api/v1/events/batch",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = TrackBatchSchema.safeParse(request.body);
      if (!parsed.success) {
        reply.status(400).send({ error: "Invalid batch payload", details: parsed.error.issues });
        return;
      }
      const ip =
        (request.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        request.ip;
      const events = await svc.trackBatch(parsed.data.events, ip);
      reply.status(201).send({ inserted: events.length, events });
    }
  );

  // GET /api/v1/events — admin: list events with filters (auth required)
  fastify.get(
    "/api/v1/events",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = AdminListSchema.safeParse(request.query);
      if (!parsed.success) {
        reply.status(400).send({ error: "Invalid query params", details: parsed.error.issues });
        return;
      }
      const result = await svc.list(parsed.data);
      reply.send(result);
    }
  );

  // GET /api/v1/events/funnel — funnel summary for CMO dashboard (auth required)
  fastify.get(
    "/api/v1/events/funnel",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = FunnelSummarySchema.safeParse(request.query);
      if (!parsed.success) {
        reply.status(400).send({ error: "Invalid query params", details: parsed.error.issues });
        return;
      }
      const result = await svc.funnelSummary(parsed.data);
      reply.send({ summary: result });
    }
  );
}
