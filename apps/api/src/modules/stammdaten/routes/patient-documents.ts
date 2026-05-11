import type { FastifyRequest, FastifyReply } from "fastify";
import { PatientDocumentService } from "../../patient-documents/services/patient-documents.js";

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
}
