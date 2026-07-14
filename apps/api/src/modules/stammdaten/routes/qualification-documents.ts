import type { FastifyReply, FastifyRequest } from "fastify";
import { deleteFile, uploadFile } from "../../documentation/services/storage.js";
import { EmployeeQualificationDocumentsService } from "../services/qualification-documents.js";

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerQualificationDocumentRoutes(fastify: any) {
  // GET /api/v1/staff/:staffId/qualifications/:assignmentId/documents
  fastify.get(
    "/api/v1/staff/:staffId/qualifications/:assignmentId/documents",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { assignmentId } = request.params as { staffId: string; assignmentId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      const service = new EmployeeQualificationDocumentsService(user.tenantId);
      const docs = await service.findByEmployeeQualificationId(assignmentId);
      return reply.code(200).send({ data: docs });
    }
  );

  fastify.post(
    "/api/v1/staff/:staffId/qualifications/:assignmentId/documents",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId, assignmentId } = request.params as {
        staffId: string;
        assignmentId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const data = await (request as any).file();
        if (!data) {
          return reply.code(400).send({
            error: { code: "BAD_REQUEST", message: "No file uploaded" },
          });
        }

        const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
        if (!allowedTypes.includes(data.mimetype)) {
          return reply.code(400).send({
            error: {
              code: "BAD_REQUEST",
              message: "Only PDF, JPG, and PNG files are allowed",
            },
          });
        }

        const chunks: Buffer[] = [];
        for await (const chunk of data.file) {
          chunks.push(chunk as Buffer);
        }
        const buffer = Buffer.concat(chunks);

        if (buffer.length > 2 * 1024 * 1024) {
          return reply.code(413).send({
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "File size exceeds maximum 2MB limit",
            },
          });
        }

        const tenantId = user.tenantId;
        const fileExtension = data.filename.split(".").pop()?.toLowerCase() ?? "pdf";
        const storageKey = `qualifications/${tenantId}/${staffId}/${assignmentId}/${Date.now()}_nachweis.${fileExtension}`;

        await uploadFile(storageKey, buffer, data.mimetype);

        const service = new EmployeeQualificationDocumentsService(tenantId);
        const doc = await service.create({
          employeeQualificationId: assignmentId,
          storageKey,
          filename: data.filename,
          mimetype: data.mimetype,
        });

        return reply.code(201).send({ data: doc });
      } catch (error) {
        console.error("Error uploading qualification document:", error);
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Upload failed",
          },
        });
      }
    }
  );

  fastify.delete(
    "/api/v1/staff/:staffId/qualifications/:assignmentId/documents/:docId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { assignmentId, docId } = request.params as {
        staffId: string;
        assignmentId: string;
        docId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      const service = new EmployeeQualificationDocumentsService(user.tenantId);
      const doc = await service.findById(docId, assignmentId);

      if (!doc) {
        return reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Document not found" },
        });
      }

      await deleteFile(doc.storageKey);
      await service.delete(docId, assignmentId);

      return reply.code(204).send();
    }
  );
}
