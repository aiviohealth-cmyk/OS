import type { FastifyInstance } from "fastify";
import { PatientDocumentService } from "../services/patient-documents.js";

const VALID_DOC_TYPES = ["kv", "arztbrief", "bescheid", "pflegeplanung", "sonstiges"] as const;

export async function patientDocumentsRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/v1/patient-documents",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, docType } = request.query as Record<string, string>;
      const svc = new PatientDocumentService(tenantId);
      const docs = await svc.list({ patientId, docType });
      return reply.send(docs);
    }
  );

  fastify.post(
    "/v1/patient-documents/upload",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      const userId = request.user?.id;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin", "coordinator"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const { patientId, docType, fileName } = request.query as Record<string, string>;

      if (!patientId) return reply.status(400).send({ error: "patientId query param is required" });
      if (!docType || !VALID_DOC_TYPES.includes(docType as any)) {
        return reply.status(400).send({
          error: `docType must be one of: ${VALID_DOC_TYPES.join(", ")}`,
        });
      }
      if (!fileName) return reply.status(400).send({ error: "fileName query param is required" });

      try {
        const chunks: Buffer[] = [];
        await new Promise<void>((resolve, reject) => {
          request.raw.on("data", (c: Buffer) => chunks.push(c));
          request.raw.on("end", resolve);
          request.raw.on("error", reject);
        });
        const fileBuffer = Buffer.concat(chunks);
        if (fileBuffer.length === 0) return reply.status(400).send({ error: "Empty file body" });

        const contentType = request.headers["content-type"] ?? "application/pdf";
        const svc = new PatientDocumentService(tenantId);
        const doc = await svc.upload({
          patientId,
          docType: docType as any,
          fileName,
          fileBuffer,
          contentType,
          uploadedBy: userId,
        });
        return reply.status(201).send(doc);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  fastify.get(
    "/v1/patient-documents/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new PatientDocumentService(tenantId);
      const doc = await svc.getById(id);
      if (!doc) return reply.status(404).send({ error: "Document not found" });
      return reply.send(doc);
    }
  );

  fastify.get(
    "/v1/patient-documents/:id/download",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      try {
        const svc = new PatientDocumentService(tenantId);
        const url = await svc.getDownloadUrl(id);
        return reply.send({ url, expiresIn: 900 });
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    }
  );

  fastify.get(
    "/v1/patient-documents/:id/download-patient/:patientId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id, patientId } = request.params as {
        id: string;
        patientId: string;
      };
      try {
        const svc = new PatientDocumentService(tenantId);
        const url = await svc.getDownloadUrlForPatient(id, patientId);
        return reply.send({ url, expiresIn: 900 });
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    }
  );

  fastify.delete(
    "/v1/patient-documents/:id",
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
        const svc = new PatientDocumentService(tenantId);
        await svc.delete(id);
        return reply.status(204).send();
      } catch (error) {
        return reply.status(404).send({ error: String(error) });
      }
    }
  );
}
