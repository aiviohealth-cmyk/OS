import type { FastifyRequest, FastifyReply } from "fastify";
import { pipeline } from "node:stream/promises";
import { DocEntriesService } from "../services/doc-entries.js";
import { DocTemplatesService } from "../services/templates.js";
import { VitalSignsService } from "../services/vital-signs.js";
import { SisAssessmentsService } from "../services/sis-assessments.js";
import { CarePlansService } from "../services/care-plans.js";
import { ExpertAssessmentsService } from "../services/expert-assessments.js";
import { WoundDocumentationService } from "../services/wound-documentation.js";
import { generatePatientPdf } from "../services/pdf-export.js";
import { uploadFile, PHOTO_BUCKET } from "../services/storage.js";
import {
  CreateDocEntrySchema,
  UpdateDocEntrySchema,
  SignDocEntrySchema,
  BulkSyncSchema,
  CreateVitalSignSchema,
  UpdateVitalSignSchema,
  VitalSignBulkSyncSchema,
  SetVitalSignThresholdSchema,
  CreateSisAssessmentSchema,
  UpdateSisAssessmentSchema,
  CreateCarePlanSchema,
  UpdateCarePlanSchema,
  CreateCarePlanItemSchema,
  CreateExpertAssessmentSchema,
  UpdateExpertAssessmentSchema,
  CreateWoundDocumentationSchema,
  UpdateWoundDocumentationSchema,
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

  // ===== Vital Signs Endpoints =====

  fastify.get(
    "/api/v1/patients/:patientId/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { from, to, limit } = request.query as Record<string, string>;
        const service = new VitalSignsService(tenantId);
        const data = await service.findByPatientId(patientId, {
          from,
          to,
          limit: limit ? Number(limit) : undefined,
        });
        return reply.code(200).send({ data });
      } catch (error) {
        return reply.code(400).send({ error: { code: "LIST_ERROR", message: String(error) } });
      }
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const body = CreateVitalSignSchema.parse(request.body);
        const service = new VitalSignsService(tenantId);
        const result = await service.create(body, userId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new VitalSignsService(tenantId);
      const result = await service.findById(id);
      if (!result) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
      return reply.code(200).send({ data: result });
    }
  );

  fastify.patch(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = UpdateVitalSignSchema.parse(request.body);
        const service = new VitalSignsService(tenantId);
        const result = await service.update(id, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.delete(
    "/api/v1/vital-signs/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const service = new VitalSignsService(tenantId);
        await service.delete(id);
        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({ error: { code: "DELETE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/patients/:patientId/vital-sign-thresholds",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const service = new VitalSignsService(tenantId);
      const data = await service.getThresholds(patientId);
      return reply.code(200).send({ data });
    }
  );

  fastify.put(
    "/api/v1/patients/:patientId/vital-sign-thresholds",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = SetVitalSignThresholdSchema.parse(request.body);
        const service = new VitalSignsService(tenantId);
        const result = await service.setThreshold(patientId, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "THRESHOLD_ERROR", message: String(error) } });
      }
    }
  );

  fastify.post(
    "/api/v1/sync/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = VitalSignBulkSyncSchema.parse(request.body);
        const service = new VitalSignsService(tenantId);
        const result = await service.bulkSync(body.entries);
        return reply.code(200).send(result);
      } catch (error) {
        return reply.code(400).send({ error: { code: "SYNC_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/sync/vital-signs",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { after } = request.query as { after?: string };
      if (!after) return reply.code(400).send({ error: { code: "INVALID_PARAMS", message: "'after' required" } });
      const service = new VitalSignsService(tenantId);
      const data = await service.getDeltaSync(new Date(after));
      return reply.code(200).send({ data });
    }
  );

  // ===== SIS Assessment Endpoints =====

  fastify.get(
    "/api/v1/patients/:patientId/sis-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const service = new SisAssessmentsService(tenantId);
      const data = await service.findByPatientId(patientId);
      return reply.code(200).send({ data });
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/sis-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const body = CreateSisAssessmentSchema.parse(request.body);
        const service = new SisAssessmentsService(tenantId);
        const result = await service.create(body, userId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/sis-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new SisAssessmentsService(tenantId);
      const result = await service.findById(id);
      if (!result) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
      return reply.code(200).send({ data: result });
    }
  );

  fastify.patch(
    "/api/v1/sis-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = UpdateSisAssessmentSchema.parse(request.body);
        const service = new SisAssessmentsService(tenantId);
        const result = await service.update(id, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: String(error) } });
      }
    }
  );

  // ===== Care Plan Endpoints =====

  fastify.get(
    "/api/v1/patients/:patientId/care-plans",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const service = new CarePlansService(tenantId);
      const data = await service.findByPatientId(patientId);
      return reply.code(200).send({ data });
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/care-plans",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const body = CreateCarePlanSchema.parse(request.body);
        const service = new CarePlansService(tenantId);
        const result = await service.create(body, userId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/care-plans/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new CarePlansService(tenantId);
      const result = await service.findById(id);
      if (!result) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
      return reply.code(200).send({ data: result });
    }
  );

  fastify.patch(
    "/api/v1/care-plans/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = UpdateCarePlanSchema.parse(request.body);
        const service = new CarePlansService(tenantId);
        const result = await service.update(id, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.post(
    "/api/v1/care-plans/:id/items",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = CreateCarePlanItemSchema.parse(request.body);
        const service = new CarePlansService(tenantId);
        const result = await service.addItem(id, body);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.delete(
    "/api/v1/care-plans/:id/items/:itemId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id, itemId } = request.params as { id: string; itemId: string };
        const service = new CarePlansService(tenantId);
        await service.removeItem(itemId, id);
        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({ error: { code: "DELETE_ERROR", message: String(error) } });
      }
    }
  );

  // ===== Expert Assessment Endpoints =====

  fastify.get(
    "/api/v1/patients/:patientId/expert-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const { standardType } = request.query as { standardType?: string };
      const service = new ExpertAssessmentsService(tenantId);
      const data = await service.findByPatientId(patientId, standardType);
      return reply.code(200).send({ data });
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/expert-assessments",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const body = CreateExpertAssessmentSchema.parse(request.body);
        const service = new ExpertAssessmentsService(tenantId);
        const result = await service.create(body, userId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/expert-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new ExpertAssessmentsService(tenantId);
      const result = await service.findById(id);
      if (!result) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
      return reply.code(200).send({ data: result });
    }
  );

  fastify.patch(
    "/api/v1/expert-assessments/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = UpdateExpertAssessmentSchema.parse(request.body);
        const service = new ExpertAssessmentsService(tenantId);
        const result = await service.update(id, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: String(error) } });
      }
    }
  );

  // ===== Wound Documentation Endpoints =====

  fastify.get(
    "/api/v1/patients/:patientId/wound-documentation",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const service = new WoundDocumentationService(tenantId);
      const data = await service.findByPatientId(patientId);
      return reply.code(200).send({ data });
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/wound-documentation",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const body = CreateWoundDocumentationSchema.parse(request.body);
        const service = new WoundDocumentationService(tenantId);
        const result = await service.create(body, userId);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/wound-documentation/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new WoundDocumentationService(tenantId);
      const result = await service.findById(id);
      if (!result) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
      return reply.code(200).send({ data: result });
    }
  );

  fastify.patch(
    "/api/v1/wound-documentation/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = UpdateWoundDocumentationSchema.parse(request.body);
        const service = new WoundDocumentationService(tenantId);
        const result = await service.update(id, body);
        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: String(error) } });
      }
    }
  );

  fastify.post(
    "/api/v1/wound-documentation/:id/photo",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = await request.file();
        if (!data) {
          return reply.code(400).send({ error: { code: "NO_FILE", message: "No file uploaded" } });
        }

        const chunks: Buffer[] = [];
        for await (const chunk of data.file) {
          chunks.push(chunk as Buffer);
        }
        const buffer = Buffer.concat(chunks);

        const storageKey = `wounds/${tenantId}/${id}/${Date.now()}_${data.filename}`;
        await uploadFile(storageKey, buffer, data.mimetype);

        const service = new WoundDocumentationService(tenantId);
        await service.savePhotoKey(id, storageKey);

        return reply.code(200).send({ data: { storageKey } });
      } catch (error) {
        return reply.code(400).send({ error: { code: "UPLOAD_ERROR", message: String(error) } });
      }
    }
  );

  fastify.get(
    "/api/v1/wound-documentation/:id/photo-url",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const service = new WoundDocumentationService(tenantId);
        const url = await service.getPhotoPresignedUrl(id);
        return reply.code(200).send({ data: { url } });
      } catch (error: any) {
        const status = error?.statusCode ?? 400;
        return reply.code(status).send({ error: { code: "PHOTO_URL_ERROR", message: String(error) } });
      }
    }
  );

  // ===== PDF Export =====

  fastify.get(
    "/api/v1/patients/:patientId/export/pdf",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { modules } = request.query as { modules?: string };
        const requestedModules = modules ? modules.split(",") : ["vitals", "sis", "care-plan", "expert", "wounds"];
        const pdfBuffer = await generatePatientPdf(tenantId, patientId, requestedModules);
        reply.header("Content-Type", "application/pdf");
        reply.header("Content-Disposition", `attachment; filename="patient-${patientId}.pdf"`);
        return reply.send(pdfBuffer);
      } catch (error) {
        return reply.code(500).send({ error: { code: "PDF_ERROR", message: String(error) } });
      }
    }
  );
}
