import type { FastifyRequest, FastifyReply } from "fastify";
import { DocEntriesService } from "../services/doc-entries.js";
import { DocTemplatesService } from "../services/templates.js";
import {
  CreateDocEntrySchema,
  UpdateDocEntrySchema,
  SignDocEntrySchema,
  BulkSyncSchema,
} from "../schemas/index.js";

export async function registerDocumentationRoutes(fastify: any) {
  // ===== Doc Entries Endpoints =====

  // GET /api/v1/patients/:patientId/doc-entries - List documentation entries for patient
  fastify.get(
    "/api/v1/patients/:patientId/doc-entries",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { docType, status, dateFrom, dateTo } = request.query as Record<string, string>;

        const service = new DocEntriesService(tenantId);
        const entries = await service.findByPatientId(patientId, {
          docType,
          status,
          dateFrom,
          dateTo,
        });

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list documentation entries",
          },
        });
      }
    }
  );

  // POST /api/v1/patients/:patientId/doc-entries - Create new documentation entry
  fastify.post(
    "/api/v1/patients/:patientId/doc-entries",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { patientId } = request.params as { patientId: string };

        const data = CreateDocEntrySchema.parse(request.body);

        const service = new DocEntriesService(tenantId);
        const entry = await service.create(data, userId);

        return reply.code(201).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create documentation entry",
          },
        });
      }
    }
  );

  // GET /api/v1/doc-entries/:entryId - Get specific documentation entry
  fastify.get(
    "/api/v1/doc-entries/:entryId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { entryId } = request.params as { entryId: string };

        const service = new DocEntriesService(tenantId);
        const entry = await service.findById(entryId);

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Documentation entry not found",
            },
          });
        }

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch documentation entry",
          },
        });
      }
    }
  );

  // PATCH /api/v1/doc-entries/:entryId - Update documentation entry
  fastify.patch(
    "/api/v1/doc-entries/:entryId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { entryId } = request.params as { entryId: string };

        const data = UpdateDocEntrySchema.parse(request.body);

        const service = new DocEntriesService(tenantId);
        const entry = await service.update(entryId, data);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update documentation entry",
          },
        });
      }
    }
  );

  // POST /api/v1/doc-entries/:entryId/sign - Sign documentation entry (make FINAL)
  fastify.post(
    "/api/v1/doc-entries/:entryId/sign",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { entryId } = request.params as { entryId: string };

        const service = new DocEntriesService(tenantId);
        const entry = await service.sign(entryId, userId);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SIGN_ERROR",
            message: error instanceof Error ? error.message : "Failed to sign documentation entry",
          },
        });
      }
    }
  );

  // DELETE /api/v1/doc-entries/:entryId - Delete documentation entry (soft delete, DRAFT only)
  fastify.delete(
    "/api/v1/doc-entries/:entryId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { entryId } = request.params as { entryId: string };

        const service = new DocEntriesService(tenantId);
        await service.delete(entryId);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete documentation entry",
          },
        });
      }
    }
  );

  // ===== Offline-Sync Endpoints =====

  // POST /api/v1/sync/doc-entries - Bulk sync documentation entries
  fastify.post(
    "/api/v1/sync/doc-entries",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = BulkSyncSchema.parse(request.body);

        const service = new DocEntriesService(tenantId);
        const result = await service.bulkSync(data.entries);

        return reply.code(200).send(result);
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SYNC_ERROR",
            message: error instanceof Error ? error.message : "Failed to sync documentation entries",
          },
        });
      }
    }
  );

  // GET /api/v1/sync/doc-entries - Delta sync (pull changes since timestamp)
  fastify.get(
    "/api/v1/sync/doc-entries",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { after } = request.query as { after: string };

        if (!after) {
          return reply.code(400).send({
            error: {
              code: "INVALID_PARAMS",
              message: "Query parameter 'after' (ISO timestamp) is required",
            },
          });
        }

        const service = new DocEntriesService(tenantId);
        const entries = await service.getDeltaSync(new Date(after));

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELTA_SYNC_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch delta sync",
          },
        });
      }
    }
  );

  // ===== Voice Endpoints (Phase 2 Stubs) =====

  // POST /api/v1/doc-entries/:entryId/voice - Upload voice for transcription
  fastify.post(
    "/api/v1/doc-entries/:entryId/voice",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Phase 2: Will integrate with AI transcription service
      return reply.code(501).send({
        error: {
          code: "NOT_IMPLEMENTED",
          message: "Voice transcription will be available in Phase 2",
        },
      });
    }
  );

  // GET /api/v1/voice-transcriptions/:transcriptionId - Check transcription status
  fastify.get(
    "/api/v1/voice-transcriptions/:transcriptionId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Phase 2: Will query voice_transcriptions table
      return reply.code(501).send({
        error: {
          code: "NOT_IMPLEMENTED",
          message: "Voice transcription will be available in Phase 2",
        },
      });
    }
  );

  // ===== Template Endpoints =====

  // GET /api/v1/doc-templates - List all templates
  fastify.get(
    "/api/v1/doc-templates",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { docType } = request.query as { docType?: string };

        const service = new DocTemplatesService(tenantId);
        let templates;

        if (docType) {
          templates = await service.getTemplatesByType(docType);
        } else {
          templates = await service.getTemplates();
        }

        return reply.code(200).send({ data: templates });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "TEMPLATES_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch templates",
          },
        });
      }
    }
  );
}
