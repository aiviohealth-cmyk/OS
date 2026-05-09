import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createReleasableTenantDb } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { z } from "zod";
import { EvoService } from "../services/evo.js";
import { processInboundKimMessagesForEvo } from "../evo/kim-evo-processor.js";

const EvoStatusUpdateSchema = z.object({
  status: z.enum(["bearbeitet", "abgerechnet", "storniert"]),
  notizen: z.string().optional(),
});

const EvoListQuerySchema = z.object({
  status: z.string().optional(),
  verordnungstyp: z
    .enum(["hilfsmittel", "heilmittel", "verbandsmittel", "hkp"])
    .optional(),
  patientId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function registerEvoRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * GET /api/v1/ti/evo
   * List eVO prescriptions for the caller's tenant.
   * Filterable by status, verordnungstyp, patientId.
   */
  fastify.get(
    "/api/v1/ti/evo",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const query = EvoListQuerySchema.parse(request.query);
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const svc = new EvoService(tenantId);
        const result = await svc.list(db, {
          status: query.status,
          verordnungstyp: query.verordnungstyp,
          patientId: query.patientId,
          page: query.page,
          limit: query.limit,
        });
        return reply.code(200).send({
          data: result.data,
          meta: { page: query.page, limit: query.limit, total: result.total },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "EVO_LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Fehler beim Abrufen der eVOs",
          },
        });
      } finally {
        await release();
      }
    },
  );

  /**
   * GET /api/v1/ti/evo/:id
   * Fetch a single eVO by ID, including the full FHIR bundle.
   */
  fastify.get(
    "/api/v1/ti/evo/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const svc = new EvoService(tenantId);
        const evo = await svc.findById(db, id);
        if (!evo) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "eVO nicht gefunden" },
          });
        }
        return reply.code(200).send({ data: evo });
      } finally {
        await release();
      }
    },
  );

  /**
   * PATCH /api/v1/ti/evo/:id
   * Update eVO status: bearbeitet → abgerechnet → storniert.
   * Records bearbeitetVon from JWT userId and timestamps automatically.
   */
  fastify.patch(
    "/api/v1/ti/evo/:id",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const userId = (request.user as any).userId as string;
      const { id } = request.params as { id: string };
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const body = EvoStatusUpdateSchema.parse(request.body);
        const svc = new EvoService(tenantId);
        const updated = await svc.updateStatus(
          db,
          id,
          body.status,
          userId,
          body.notizen,
        );
        if (!updated) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "eVO nicht gefunden" },
          });
        }
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "EVO_UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      } finally {
        await release();
      }
    },
  );

  /**
   * GET /api/v1/patients/:patientId/evo
   * List all eVOs for a specific patient — used by the nursing staff patient profile view.
   */
  fastify.get(
    "/api/v1/patients/:patientId/evo",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { patientId } = request.params as { patientId: string };
      const { db, release } = createReleasableTenantDb(tenantId);
      try {
        const svc = new EvoService(tenantId);
        const evos = await svc.listByPatient(db, patientId);
        return reply.code(200).send({ data: evos });
      } finally {
        await release();
      }
    },
  );

  /**
   * POST /api/v1/ti/evo/sync-from-kim
   * Process unread inbound KIM messages and extract/create eVO records.
   * In production, triggered by KIM gateway webhook or scheduled sync job.
   * Restricted to admin users. In production, payloads are loaded from S3
   * internally; attachmentPayloads override is only accepted when
   * KIM_PAYLOAD_OVERRIDE=1 is set (integration test environments only).
   */
  fastify.post(
    "/api/v1/ti/evo/sync-from-kim",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      if (user.role !== "admin") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Nur Administratoren können den KIM-Sync auslösen",
          },
        });
      }

      const tenantId = user.tenantId as TenantId;
      const { release } = createReleasableTenantDb(tenantId);
      try {
        const body = (request.body ?? {}) as {
          attachmentPayloads?: Record<string, string>;
        };

        // attachmentPayloads override is only accepted in integration test mode.
        // In production the processor will load payloads from S3 internally.
        const allowOverride = process.env["KIM_PAYLOAD_OVERRIDE"] === "1";
        const payloads = allowOverride
          ? new Map(Object.entries(body.attachmentPayloads ?? {}))
          : new Map<string, string>();

        const results = await processInboundKimMessagesForEvo(
          tenantId,
          payloads,
        );
        const created = results.filter((r) => !r.skipped).length;
        return reply.code(200).send({
          data: {
            processed: results.length,
            evoCreated: created,
            skipped: results.length - created,
            results,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "EVO_SYNC_ERROR",
            message:
              error instanceof Error ? error.message : "Sync fehlgeschlagen",
          },
        });
      } finally {
        await release();
      }
    },
  );
}
