import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { EmployeeDocumentsService } from "../services/employee-documents.js";
import {
  uploadFile,
  getPresignedUrl,
  deleteFile,
} from "../../documentation/services/storage.js";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const UploadSchema = z.object({
  documentType: z.enum([
    "arbeitsvertrag",
    "lohnabrechnung",
    "zeugnis",
    "zertifikat",
    "sonstiges",
  ]),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.includes(v), {
    message: "Unsupported MIME type",
  }),
  data: z.string().min(1), // base64-encoded file content
});

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerEmployeeDocumentsRoutes(fastify: any) {
  // GET /api/v1/staff/:staffId/documents — list current (non-superseded) versions
  fastify.get(
    "/api/v1/staff/:staffId/documents",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply
          .code(403)
          .send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new EmployeeDocumentsService(tenantId);
      const docs = await service.listCurrent(staffId);
      return reply.code(200).send({ data: docs });
    },
  );

  // POST /api/v1/staff/:staffId/documents — upload, supersedes previous version
  fastify.post(
    "/api/v1/staff/:staffId/documents",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply
          .code(403)
          .send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const body = UploadSchema.parse(request.body);
        const fileBuffer = Buffer.from(body.data, "base64");

        if (fileBuffer.length > 20 * 1024 * 1024) {
          return reply
            .code(400)
            .send({ error: { code: "FILE_TOO_LARGE", message: "Max 20 MB" } });
        }

        const storageKey = `employee-docs/${tenantId}/${staffId}/${Date.now()}_${body.fileName}`;
        await uploadFile(storageKey, fileBuffer, body.mimeType);

        const service = new EmployeeDocumentsService(tenantId);
        const doc = await service.upload({
          staffId,
          documentType: body.documentType,
          fileName: body.fileName,
          storageKey,
          mimeType: body.mimeType,
          sizeBytes: fileBuffer.length,
          uploadedByUserId: user.id ?? null,
        });

        return reply.code(201).send({ data: doc });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply
            .code(422)
            .send({
              error: { code: "VALIDATION_ERROR", message: error.message },
            });
        }
        return reply.code(400).send({
          error: {
            code: "UPLOAD_ERROR",
            message: error instanceof Error ? error.message : "Upload failed",
          },
        });
      }
    },
  );

  // GET /api/v1/staff/:staffId/documents/:docId/download — presigned S3 URL
  fastify.get(
    "/api/v1/staff/:staffId/documents/:docId/download",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { staffId, docId } = request.params as {
        staffId: string;
        docId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply
          .code(403)
          .send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new EmployeeDocumentsService(tenantId);
      const doc = await service.findById(docId, staffId);

      if (!doc) {
        return reply
          .code(404)
          .send({
            error: { code: "NOT_FOUND", message: "Document not found" },
          });
      }

      const url = await getPresignedUrl(doc.storageKey, 900);
      return reply
        .code(200)
        .send({ url, fileName: doc.fileName, mimeType: doc.mimeType });
    },
  );

  // DELETE /api/v1/staff/:staffId/documents/:docId
  fastify.delete(
    "/api/v1/staff/:staffId/documents/:docId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { staffId, docId } = request.params as {
        staffId: string;
        docId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply
          .code(403)
          .send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new EmployeeDocumentsService(tenantId);
      const doc = await service.findById(docId, staffId);

      if (!doc) {
        return reply
          .code(404)
          .send({
            error: { code: "NOT_FOUND", message: "Document not found" },
          });
      }

      await deleteFile(doc.storageKey);
      await service.delete(docId, staffId);

      return reply.code(204).send();
    },
  );

  // GET /api/v1/staff/:staffId/documents/:docId/versions — version history
  fastify.get(
    "/api/v1/staff/:staffId/documents/:docId/versions",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { staffId, docId } = request.params as {
        staffId: string;
        docId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply
          .code(403)
          .send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new EmployeeDocumentsService(tenantId);
      const versions = await service.listVersions(docId, staffId);

      if (!versions) {
        return reply
          .code(404)
          .send({
            error: { code: "NOT_FOUND", message: "Document not found" },
          });
      }

      return reply.code(200).send({ data: versions });
    },
  );
}
