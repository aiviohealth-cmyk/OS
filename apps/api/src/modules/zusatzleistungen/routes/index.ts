import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createReleasableTenantDb, sessions, eq, and } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { AbrechnungPrecheckRequestSchema } from "../schemas/index.js";
import { AbrechnungPrecheckService } from "../services/precheck.service.js";
import { ZusatzleistungsDetectionService } from "../services/detection.service.js";
import { loadPlannedLkNumbers } from "../services/lk-helper.js";
import { detectFallFromText } from "../../voice/services/nlp-processor.js";

const precheckService = new AbrechnungPrecheckService();
const detectionService = new ZusatzleistungsDetectionService();

export async function registerZusatzleistungenRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * POST /api/v1/sessions/:sessionId/abrechnung-precheck
   *
   * Kassenfähigkeitsprüfung for confirmed ⚡-items.
   * Called after caregiver confirms Zusatzleistungen on the summary screen,
   * before final session release.
   */
  fastify.post(
    "/api/v1/sessions/:sessionId/abrechnung-precheck",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { sessionId } = request.params as { sessionId: string };
      const body = AbrechnungPrecheckRequestSchema.parse(request.body);

      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const session = await db.query.sessions.findFirst({
          where: and(
            eq(sessions.id, sessionId),
            eq(sessions.tenantId, tenantId),
          ),
        });

        if (!session) {
          return reply.code(404).send({
            error: { code: "SESSION_NOT_FOUND", message: "Session not found" },
          });
        }

        const result = await precheckService.runPrecheck(
          db,
          session.patientId,
          body,
        );

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Precheck failed";
        const statusCode = message.includes("not found") ? 404 : 422;
        return reply.code(statusCode).send({
          error: { code: "PRECHECK_ERROR", message },
        });
      } finally {
        await release();
      }
    },
  );

  /**
   * POST /api/v1/sessions/:sessionId/detect-zusatzleistungen
   *
   * On-demand detection trigger: re-runs detection against all transcription
   * chunks of a session. Useful if the client needs to re-evaluate without
   * a new voice ingest (e.g. after editing the structured document).
   */
  fastify.post(
    "/api/v1/sessions/:sessionId/detect-zusatzleistungen",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { sessionId } = request.params as { sessionId: string };

      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const session = await db.query.sessions.findFirst({
          where: and(
            eq(sessions.id, sessionId),
            eq(sessions.tenantId, tenantId),
          ),
        });

        if (!session) {
          return reply.code(404).send({
            error: { code: "SESSION_NOT_FOUND", message: "Session not found" },
          });
        }

        const chunks = await db.query.sessionTranscriptionChunks.findMany({
          where: and(
            eq(sessions.id, sessionId),
            eq(sessions.tenantId, tenantId),
          ),
        });

        const transcriptText = chunks.map((c) => c.rawText ?? "").join(" ");

        const extractedLkNumbers: string[] = chunks.flatMap(
          (c) => (c.extractedLeistungen as string[] | null) ?? [],
        );

        const plannedLkNumbers = await loadPlannedLkNumbers(
          db,
          tenantId,
          session.patientId,
        );

        const sessionDurationMinutes =
          session.stoppedAt && session.createdAt
            ? Math.round(
                (new Date(session.stoppedAt).getTime() -
                  new Date(session.createdAt).getTime()) /
                  60000,
              )
            : undefined;

        const detections = detectionService.detect({
          transcript: transcriptText,
          structuredDoc: {
            leistungskomplexe: extractedLkNumbers,
            // Use the same keyword detection as the NLP processor (ingest path)
            sturz_erkannt: detectFallFromText(transcriptText),
          },
          plannedLkNumbers,
          sessionDurationMinutes,
        });

        return reply.code(200).send({ data: { detections } });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Detection failed";
        return reply.code(422).send({
          error: { code: "DETECTION_ERROR", message },
        });
      } finally {
        await release();
      }
    },
  );
}
