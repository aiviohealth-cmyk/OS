import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { EmailSequenceService } from "../services/email-sequence.service.js";
<<<<<<< HEAD
=======
import type { EmailDispatchService } from "../services/email-dispatch.service.js";
>>>>>>> develop
import { EventsService } from "../../events/service.js";
import { EventTypes } from "../../events/types.js";

// 1×1 transparent GIF — returned by the open-tracking pixel endpoint.
const TRACKING_PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

const sequenceService = new EmailSequenceService();
const eventsService = new EventsService();

const UnsubscribeBodySchema = z.object({
  token: z.string().min(1),
});

const TrackOpenQuerySchema = z.object({
  token: z.string().min(1),
});

const TrackClickQuerySchema = z.object({
  token: z.string().min(1),
  url: z.string().url(),
});

<<<<<<< HEAD
export async function registerEmailRoutes(fastify: FastifyInstance) {
=======
export async function registerEmailRoutes(
  fastify: FastifyInstance,
  dispatchService: EmailDispatchService
) {
>>>>>>> develop
  // -----------------------------------------------------------------------
  // Open tracking pixel — fires voice_activation_email_opened event
  // GET /api/email/track/open?token={{TOKEN}}
  // Public endpoint — no auth (called by email client rendering pixel).
  // -----------------------------------------------------------------------
  fastify.get("/api/email/track/open", async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = TrackOpenQuerySchema.safeParse(request.query);

    if (parsed.success) {
      const payload = sequenceService.verifyTrackingToken(parsed.data.token);
      if (payload?.userId) {
        const ua = (request.headers["user-agent"] ?? "").toLowerCase();
        const device = ua.includes("mobile")
          ? "mobile"
          : ua.includes("tablet")
            ? "tablet"
            : "desktop";

        const client = ua.includes("gmail")
          ? "gmail"
          : ua.includes("outlook")
            ? "outlook"
            : ua.includes("apple mail") || ua.includes("applemail")
              ? "apple"
              : ua.includes("thunderbird")
                ? "thunderbird"
                : "unknown";

        const openedAt = new Date();

        // Fire event without blocking reply
        eventsService
          .track({
            eventType: EventTypes.VOICE_ACTIVATION_EMAIL_OPENED,
            userId: payload.userId,
            source: "server",
            properties: {
              email_sequence_day: payload.day,
              email_id: payload.emailId,
              client,
              device,
              client_detected_method: "user_agent",
              campaign_id: payload.sequenceId,
            },
            occurredAt: openedAt.toISOString(),
          })
          .catch(() => {
            // Non-fatal: pixel delivery must not fail due to analytics errors
          });
      }
    }

    reply
      .header("Content-Type", "image/gif")
      .header("Cache-Control", "no-store, no-cache, must-revalidate, private")
      .header("Pragma", "no-cache")
      .status(200)
      .send(TRACKING_PIXEL);
  });

  // -----------------------------------------------------------------------
  // Click redirect — fires voice_activation_email_clicked, then redirects
  // GET /api/email/track/click?token={{TOKEN}}&url={{ENCODED_URL}}
  // Public endpoint — no auth.
  // -----------------------------------------------------------------------
  fastify.get("/api/email/track/click", async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = TrackClickQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      reply.status(400).send({ error: "Invalid tracking parameters" });
      return;
    }

    const { token, url: destinationUrl } = parsed.data;

<<<<<<< HEAD
    // Whitelist: only allow redirects to aivio.de domains
    let safeUrl: URL;
    try {
      safeUrl = new URL(destinationUrl);
      if (!safeUrl.hostname.endsWith("aivio.de") && safeUrl.hostname !== "aivio.de") {
=======
    // Whitelist: only allow redirects to aivio.health domains
    let safeUrl: URL;
    try {
      safeUrl = new URL(destinationUrl);
      if (!safeUrl.hostname.endsWith("aivio.health") && safeUrl.hostname !== "aivio.health") {
>>>>>>> develop
        reply.status(400).send({ error: "Redirect target not allowed" });
        return;
      }
    } catch {
      reply.status(400).send({ error: "Invalid URL" });
      return;
    }

    const payload = sequenceService.verifyTrackingToken(token);
    if (payload?.userId) {
      const utmCampaign = safeUrl.searchParams.get("utm_campaign") ?? undefined;
      const utmContent = safeUrl.searchParams.get("utm_content") ?? undefined;
      const utmMedium = safeUrl.searchParams.get("utm_medium") ?? undefined;
      const utmSource = safeUrl.searchParams.get("utm_source") ?? undefined;

      eventsService
        .track({
          eventType: EventTypes.VOICE_ACTIVATION_EMAIL_CLICKED,
          userId: payload.userId,
          source: "server",
          properties: {
            email_sequence_day: payload.day,
            email_id: payload.emailId,
            link_url: destinationUrl,
            utm_campaign: utmCampaign,
            utm_content: utmContent,
            utm_medium: utmMedium,
            utm_source: utmSource,
            campaign_id: payload.sequenceId,
          },
        })
        .catch(() => {});
    }

    reply.redirect(safeUrl.toString(), 302);
  });

  // -----------------------------------------------------------------------
  // Unsubscribe — POST /api/email/unsubscribe
  // Body: { token: string }
  // Idempotent: 200 on first and subsequent calls.
  // -----------------------------------------------------------------------
  fastify.post("/api/email/unsubscribe", async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = UnsubscribeBodySchema.safeParse(request.body);
    if (!parsed.success) {
      reply.status(400).send({ error: "Invalid request body", details: parsed.error.issues });
      return;
    }

    const payload = sequenceService.verifyTrackingToken(parsed.data.token);
    if (!payload || payload.type !== "unsubscribe") {
      reply.status(400).send({ error: "Invalid or expired unsubscribe token" });
      return;
    }

    await sequenceService.unsubscribe(payload.userId, payload.sequenceId);
    reply.status(200).send({ success: true });
  });

  // -----------------------------------------------------------------------
  // Unsubscribe confirmation page — browser-friendly redirect
  // GET /api/email/unsubscribe/confirm?token={{TOKEN}}
  // -----------------------------------------------------------------------
  fastify.get(
    "/api/email/unsubscribe/confirm",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = request.query as Record<string, string>;
      const token = query["token"];

      if (!token) {
        reply.status(400).send({ error: "Missing token" });
        return;
      }

      const payload = sequenceService.verifyTrackingToken(token);
      if (!payload || payload.type !== "unsubscribe") {
        reply.status(400).send({ error: "Invalid or expired unsubscribe token" });
        return;
      }

      await sequenceService.unsubscribe(payload.userId, payload.sequenceId);

      // Redirect to the app's unsubscribe confirmation page
<<<<<<< HEAD
      const appUrl = process.env["APP_URL"] ?? "https://app.aivio.de";
=======
      const appUrl = process.env["APP_URL"] ?? "https://app.aivio.health";
>>>>>>> develop
      reply.redirect(`${appUrl}/email/unsubscribed?confirmed=1`, 302);
    }
  );

  // -----------------------------------------------------------------------
  // Internal: enroll user on signup — called server-side after user created
  // POST /api/email/internal/enroll  (no external exposure, internal use only)
  // -----------------------------------------------------------------------
  fastify.post(
    "/api/email/internal/enroll",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const schema = z.object({
        userId: z.string().uuid(),
        userCreatedAt: z.string().datetime(),
        isTestSend: z.boolean().default(false),
      });

      const parsed = schema.safeParse(request.body);
      if (!parsed.success) {
        reply.status(400).send({ error: "Invalid payload", details: parsed.error.issues });
        return;
      }

      await sequenceService.enrollUser(parsed.data.userId, new Date(parsed.data.userCreatedAt));
      reply.status(201).send({ enrolled: true });
    }
  );
<<<<<<< HEAD
=======

  // -----------------------------------------------------------------------
  // Internal: force-send a specific sequence day for staging verification
  // POST /api/email/internal/test-send
  // Body: { userId, day, toOverride? }
  // Sends immediately regardless of scheduledAt; marks isTestSend=true.
  // -----------------------------------------------------------------------
  fastify.post(
    "/api/email/internal/test-send",
    { onRequest: [(fastify as any).authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const schema = z.object({
        userId: z.string().uuid(),
        day: z
          .number()
          .int()
          .refine((d) => [3, 5, 7].includes(d), {
            message: "day must be 3, 5, or 7",
          }),
        toOverride: z.string().email().optional(),
      });

      if ((request.user as any).role !== "admin") {
        reply.status(403).send({ error: "Admin role required" });
        return;
      }

      const parsed = schema.safeParse(request.body);
      if (!parsed.success) {
        reply.status(400).send({ error: "Invalid payload", details: parsed.error.issues });
        return;
      }

      await dispatchService.sendTestEmail({
        userId: parsed.data.userId,
        day: parsed.data.day,
        toOverride: parsed.data.toOverride,
      });

      reply.status(200).send({ sent: true, day: parsed.data.day });
    }
  );
>>>>>>> develop
}
