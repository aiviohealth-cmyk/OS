import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { EventsService } from "./service.js";
import { EventTypes } from "./types.js";

// 1×1 transparent GIF for email open tracking pixel
const TRACKING_PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

const TrackEmailOpenSchema = z.object({
  t: z.enum(["voice-day3", "voice-day5", "voice-day7"]).optional(),
  tid: z.string().max(128).optional(),
});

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
  fastify.post(
    "/api/v1/events",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = TrackEventSchema.safeParse(request.body);
      if (!parsed.success) {
        reply
          .status(400)
          .send({
            error: "Invalid event payload",
            details: parsed.error.issues,
          });
        return;
      }
      const ip =
        (request.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        request.ip;
      const event = await svc.track(parsed.data as any, ip);
      reply.status(201).send(event);
    },
  );

  // POST /api/v1/events/batch — ingest up to 100 events at once (no auth required)
  fastify.post(
    "/api/v1/events/batch",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = TrackBatchSchema.safeParse(request.body);
      if (!parsed.success) {
        reply
          .status(400)
          .send({
            error: "Invalid batch payload",
            details: parsed.error.issues,
          });
        return;
      }
      const ip =
        (request.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        request.ip;
      const events = await svc.trackBatch(parsed.data.events as any, ip);
      reply.status(201).send({ inserted: events.length, events });
    },
  );

  // GET /api/v1/events — admin: list events with filters (auth required)
  fastify.get(
    "/api/v1/events",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = AdminListSchema.safeParse(request.query);
      if (!parsed.success) {
        reply
          .status(400)
          .send({
            error: "Invalid query params",
            details: parsed.error.issues,
          });
        return;
      }
      const result = await svc.list(parsed.data);
      reply.send(result);
    },
  );

  // GET /api/v1/events/funnel — funnel summary for CMO dashboard (auth required)
  fastify.get(
    "/api/v1/events/funnel",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = FunnelSummarySchema.safeParse(request.query);
      if (!parsed.success) {
        reply
          .status(400)
          .send({
            error: "Invalid query params",
            details: parsed.error.issues,
          });
        return;
      }
      const result = await svc.funnelSummary(parsed.data as any);
      reply.send({ summary: result });
    },
  );

  // GET /api/v1/email/open — 1×1 tracking pixel for voice documentation emails (no auth, public)
  // Called by email clients when the recipient opens the email.
  // Returns a transparent GIF and asynchronously records the open event.
  // URL for templates: https://api.aivio.health/api/v1/email/open?t=voice-day3
  fastify.get(
    "/api/v1/email/open",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = TrackEmailOpenSchema.safeParse(request.query);
      if (parsed.success) {
        const { t: template, tid } = parsed.data;
        const ip =
          (request.headers["x-forwarded-for"] as string)
            ?.split(",")[0]
            ?.trim() || request.ip;
        const ua = (
          (request.headers["user-agent"] as string) ?? ""
        ).toLowerCase();
        const client = ua.includes("gmail")
          ? "gmail"
          : ua.includes("outlook")
            ? "outlook"
            : ua.includes("applemail") || ua.includes("apple mail")
              ? "apple"
              : ua.includes("thunderbird")
                ? "thunderbird"
                : "unknown";

        // Fire-and-forget — never block the pixel response
        svc
          .track(
            {
              eventType: EventTypes.VOICE_ACTIVATION_EMAIL_OPENED,
              tenantId: tid,
              source: "server",
              properties: { template: template ?? "unknown", client },
            },
            ip,
          )
          .catch(() => {});
      }

      reply
        .header("Content-Type", "image/gif")
        .header("Cache-Control", "no-cache, no-store, must-revalidate")
        .header("Pragma", "no-cache")
        .header("Expires", "0")
        .status(200)
        .send(TRACKING_PIXEL);
    },
  );
}
