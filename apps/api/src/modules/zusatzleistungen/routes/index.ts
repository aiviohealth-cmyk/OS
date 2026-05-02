import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import {
  createTenantDb,
  sessions,
  contracts,
  contractLeistungen,
  leistungskomplexe,
  eq,
  and,
  isNull,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { AbrechnungPrecheckRequestSchema } from "../schemas/index.js";
import { AbrechnungPrecheckService } from "../services/precheck.service.js";
import { ZusatzleistungsDetectionService } from "../services/detection.service.js";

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
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const { sessionId } = request.params as { sessionId: string };
        const body = AbrechnungPrecheckRequestSchema.parse(request.body);

        const db = await createTenantDb(tenantId);

        // Load session to get patientId
        const session = await db.query.sessions.findFirst({
          where: and(eq(sessions.id, sessionId), eq(sessions.tenantId, tenantId)),
        });

        if (!session) {
          return reply.code(404).send({
            error: { code: "SESSION_NOT_FOUND", message: "Session not found" },
          });
        }

        const result = await precheckService.runPrecheck(
          db,
          session.patientId,
          body
        );

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Precheck failed";
        const statusCode = message.includes("not found") ? 404 : 422;
        return reply.code(statusCode).send({
          error: { code: "PRECHECK_ERROR", message },
        });
      }
    }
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
      try {
        const tenantId = (request.user as any).tenantId as TenantId;
        const { sessionId } = request.params as { sessionId: string };

        const db = await createTenantDb(tenantId);

        // Load session with transcription chunks
        const session = await db.query.sessions.findFirst({
          where: and(eq(sessions.id, sessionId), eq(sessions.tenantId, tenantId)),
        });

        if (!session) {
          return reply.code(404).send({
            error: { code: "SESSION_NOT_FOUND", message: "Session not found" },
          });
        }

        // Load transcription chunks
        const chunks = await db.query.sessionTranscriptionChunks.findMany({
          where: and(
            eq(sessions.id, sessionId),
            eq(sessions.tenantId, tenantId)
          ),
        });

        // Aggregate raw text across all chunks
        const transcriptText = chunks.map((c) => c.rawText ?? "").join(" ");

        // Aggregate extracted services from all chunks
        const extractedLkNumbers: string[] = chunks.flatMap(
          (c) => (c.extractedLeistungen as string[] | null) ?? []
        );

        // Load patient's planned LK numbers from active contract
        const plannedLkNumbers = await loadPlannedLkNumbers(
          db,
          tenantId,
          session.patientId
        );

        // Compute session duration
        const sessionDurationMinutes =
          session.stoppedAt && session.createdAt
            ? Math.round(
                (new Date(session.stoppedAt).getTime() -
                  new Date(session.createdAt).getTime()) /
                  60000
              )
            : undefined;

        const detections = detectionService.detect({
          transcript: transcriptText,
          structuredDoc: {
            leistungskomplexe: extractedLkNumbers,
            sturz_erkannt: chunks.some(
              (c) => (c.extractedZusatzleistungen as any[])?.some((z) => z.code === "STURZ")
            ),
          },
          plannedLkNumbers,
          sessionDurationMinutes,
        });

        return reply.code(200).send({ data: { detections } });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Detection failed";
        return reply.code(422).send({
          error: { code: "DETECTION_ERROR", message },
        });
      }
    }
  );
}

async function loadPlannedLkNumbers(
  db: Awaited<ReturnType<typeof createTenantDb>>,
  tenantId: TenantId,
  patientId: string
): Promise<string[]> {
  const today = new Date().toISOString().split("T")[0]!;

  // Find active contract for patient
  const contract = await db.query.contracts.findFirst({
    where: and(
      eq(contracts.patientId, patientId),
      eq(contracts.tenantId, tenantId),
      eq(contracts.status, "active"),
      isNull(contracts.deletedAt)
    ),
  });

  if (!contract) return [];

  // Load LK numbers from contract leistungen
  const rows = await db
    .select({ lkNumber: leistungskomplexe.lkNumber })
    .from(contractLeistungen)
    .innerJoin(leistungskomplexe, eq(contractLeistungen.leistungskomplexId, leistungskomplexe.id))
    .where(eq(contractLeistungen.contractId, contract.id));

  return rows.map((r) => r.lkNumber);
}
