// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { EmployeeDocumentService } from "../services/employee-documents.js";

const VALID_DOC_TYPES = [
  "arbeitsvertrag",
  "lohnabrechnung",
  "bescheinigung",
  "other",
] as const;

export async function employeeDocumentsRoutes(fastify: FastifyInstance) {
  // GET /v1/employee-documents — list (admin: all; filtered by staffId)
  fastify.get(
    "/v1/employee-documents",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, docType } = request.query as Record<string, string>;
      const svc = new EmployeeDocumentService(tenantId);
      const docs = await svc.list({ staffId, docType });
      return reply.send(docs);
    },
  );

  // POST /v1/employee-documents/upload
  // Raw body upload. Pass metadata as query params:
  //   ?staffId=<id>&docType=<type>&fileName=<name>&year=<YYYY>&month=<MM>
  // Content-Type header determines MIME type.
  fastify.post(
    "/v1/employee-documents/upload",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      const userId = request.user?.id;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin", "coordinator"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const { staffId, docType, fileName, year, month } =
        request.query as Record<string, string>;

      if (!staffId)
        return reply
          .status(400)
          .send({ error: "staffId query param is required" });
      if (!docType || !VALID_DOC_TYPES.includes(docType as any)) {
        return reply
          .status(400)
          .send({
            error: `docType must be one of: ${VALID_DOC_TYPES.join(", ")}`,
          });
      }
      if (!fileName)
        return reply
          .status(400)
          .send({ error: "fileName query param is required" });

      try {
        const chunks: Buffer[] = [];
        await new Promise<void>((resolve, reject) => {
          request.raw.on("data", (c: Buffer) => chunks.push(c));
          request.raw.on("end", resolve);
          request.raw.on("error", reject);
        });
        const fileBuffer = Buffer.concat(chunks);
        if (fileBuffer.length === 0)
          return reply.status(400).send({ error: "Empty file body" });

        const contentType =
          request.headers["content-type"] ?? "application/pdf";
        const svc = new EmployeeDocumentService(tenantId);
        const doc = await svc.upload({
          staffId,
          docType: docType as any,
          fileName,
          fileBuffer,
          contentType,
          uploadedBy: userId,
          year: year ? Number(year) : undefined,
          month: month ? Number(month) : undefined,
        });
        return reply.status(201).send(doc);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/employee-documents/:id — get document metadata
  fastify.get(
    "/v1/employee-documents/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EmployeeDocumentService(tenantId);
      const doc = await svc.getById(id);
      if (!doc) return reply.status(404).send({ error: "Document not found" });
      return reply.send(doc);
    },
  );

  // GET /v1/employee-documents/:id/download — presigned download URL (admin/coordinator)
  fastify.get(
    "/v1/employee-documents/:id/download",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      try {
        const svc = new EmployeeDocumentService(tenantId);
        const url = await svc.getDownloadUrl(id);
        return reply.send({ url, expiresIn: 900 });
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    },
  );

  // GET /v1/employee-documents/:id/download-self/:staffId
  // Staff-scoped download: only returns URL if the doc belongs to the given staffId.
  fastify.get(
    "/v1/employee-documents/:id/download-self/:staffId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id, staffId } = request.params as { id: string; staffId: string };
      try {
        const svc = new EmployeeDocumentService(tenantId);
        const url = await svc.getDownloadUrlForStaff(id, staffId);
        return reply.send({ url, expiresIn: 900 });
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/employee-documents/:id — admin deletes document
  fastify.delete(
    "/v1/employee-documents/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin", "coordinator"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const { id } = request.params as { id: string };
      try {
        const svc = new EmployeeDocumentService(tenantId);
        await svc.delete(id);
        return reply.status(204).send();
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    },
  );
}
