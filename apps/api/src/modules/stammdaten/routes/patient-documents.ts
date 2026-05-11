import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { PatientDocumentService } from "../../patient-documents/services/patient-documents.js";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const UploadSchema = z.object({
  documentType: z.enum(["kv", "arztbrief", "bescheid", "pflegeplanung", "sonstiges"]),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.includes(v), {
    message: "Unsupported MIME type",
  }),
  data: z.string().min(1),
});

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerPatientDocumentsRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/documents",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List documents for a patient",
        tags: ["Stammdaten", "Documents"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        querystring: {
          type: "object",
          properties: {
            docType: {
              type: "string",
              enum: ["kv", "arztbrief", "bescheid", "pflegeplanung", "sonstiges"],
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { docType } = request.query as Record<string, string | undefined>;

        const svc = new PatientDocumentService(tenantId);
        const docs = await svc.list({ patientId, docType });

        return reply.code(200).send({
          data: docs.map((doc) => ({
            id: doc.id,
            type: doc.documentType,
            name: doc.fileName,
            createdAt: doc.createdAt,
            uploadedBy: doc.uploadedByUserId,
            downloadUrl: `/api/v1/patient-documents/${doc.id}/download`,
          })),
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list documents",
          },
        });
      }
    }
  );

  fastify.get(
    "/api/v1/patient-documents/:id/download",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get presigned download URL for a patient document",
        tags: ["Stammdaten", "Documents"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const svc = new PatientDocumentService(tenantId);
        const url = await svc.getDownloadUrl(id);

        return reply.code(200).send({ url, expiresIn: 900 });
      } catch (error) {
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: error instanceof Error ? error.message : "Document not found",
          },
        });
      }
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/documents",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Upload a document for a patient",
        tags: ["Stammdaten", "Documents"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            documentType: {
              type: "string",
              enum: ["kv", "arztbrief", "bescheid", "pflegeplanung", "sonstiges"],
            },
            fileName: { type: "string" },
            mimeType: { type: "string" },
            data: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { patientId } = request.params as { patientId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const body = UploadSchema.parse(request.body);
        const fileBuffer = Buffer.from(body.data, "base64");

        if (fileBuffer.length > 20 * 1024 * 1024) {
          return reply.code(400).send({ error: { code: "FILE_TOO_LARGE", message: "Max 20 MB" } });
        }

        const svc = new PatientDocumentService(tenantId);
        const doc = await svc.upload({
          patientId,
          docType: body.documentType as any,
          fileName: body.fileName,
          fileBuffer,
          contentType: body.mimeType,
          uploadedBy: user.id ?? null,
        });

        return reply.code(201).send({
          data: {
            id: doc.id,
            type: doc.documentType,
            name: doc.fileName,
            createdAt: doc.createdAt,
            uploadedBy: doc.uploadedByUserId,
            downloadUrl: `/api/v1/patient-documents/${doc.id}/download`,
          },
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply
            .code(422)
            .send({ error: { code: "VALIDATION_ERROR", message: error.message } });
        }
        return reply.code(400).send({
          error: {
            code: "UPLOAD_ERROR",
            message: error instanceof Error ? error.message : "Upload failed",
          },
        });
      }
    }
  );
}
