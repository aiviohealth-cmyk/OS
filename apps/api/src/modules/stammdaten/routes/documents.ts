// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db, staffDocuments, eq, and } from "@aivio/db";
import {
  uploadFile,
  getPresignedUrl,
  deleteFile,
} from "../../documentation/services/storage.js";

const ALLOWED_CONTENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const uploadSchema = z.object({
  documentType: z.enum([
    "arbeitsvertrag",
    "lohnabrechnung",
    "zeugnis",
    "sonstiges",
  ]),
  filename: z.string().min(1).max(255),
  contentType: z.string().refine((v) => ALLOWED_CONTENT_TYPES.includes(v), {
    message: "Unsupported content type",
  }),
  data: z.string().min(1), // base64-encoded file content
});

export async function staffDocumentsRoutes(fastify: FastifyInstance) {
  // POST /v1/mitarbeitende/:staffId/documents — Admin-only
  fastify.post<{ Params: { staffId: string } }>(
    "/v1/mitarbeitende/:staffId/documents",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const userRole = (request.user as any).role;
      if (userRole !== "admin") {
        return reply
          .status(403)
          .send({ error: "Nur Admins dürfen HR-Dokumente hochladen" });
      }

      const { staffId } = request.params;
      const userId = (request.user as any).sub ?? (request.user as any).id;

      try {
        const body = uploadSchema.parse(request.body);

        const fileBuffer = Buffer.from(body.data, "base64");
        if (fileBuffer.length > 20 * 1024 * 1024) {
          return reply
            .status(400)
            .send({ error: "File too large (max 20 MB)" });
        }

        const storageKey = `staff-docs/${tenantId}/${staffId}/${Date.now()}_${body.filename}`;
        await uploadFile(storageKey, fileBuffer, body.contentType);

        const [doc] = await db
          .insert(staffDocuments)
          .values({
            tenantId,
            staffId,
            documentType: body.documentType,
            filename: body.filename,
            storageKey,
            uploadedByUserId: userId ?? null,
          })
          .returning();

        return reply.status(201).send(doc);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/mitarbeitende/:staffId/documents — Admin + Self-Service-Token
  fastify.get<{ Params: { staffId: string } }>(
    "/v1/mitarbeitende/:staffId/documents",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId } = request.params;
      const callerStaffId = (request.user as any).staffId;

      // Self-service token can only see own documents
      const isSelfService = (request.user as any).isSelfService === true;
      if (isSelfService && callerStaffId !== staffId) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const docs = await db
        .select()
        .from(staffDocuments)
        .where(
          and(
            eq(staffDocuments.tenantId, tenantId),
            eq(staffDocuments.staffId, staffId),
          ),
        )
        .orderBy(staffDocuments.uploadedAt);

      return reply.send({ data: docs });
    },
  );

  // GET /v1/mitarbeitende/:staffId/documents/:id/download — presigned URL
  fastify.get<{ Params: { staffId: string; id: string } }>(
    "/v1/mitarbeitende/:staffId/documents/:id/download",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, id } = request.params;
      const callerStaffId = (request.user as any).staffId;
      const isSelfService = (request.user as any).isSelfService === true;
      if (isSelfService && callerStaffId !== staffId) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const [doc] = await db
        .select()
        .from(staffDocuments)
        .where(
          and(
            eq(staffDocuments.id, id),
            eq(staffDocuments.tenantId, tenantId),
            eq(staffDocuments.staffId, staffId),
          ),
        )
        .limit(1);

      if (!doc) return reply.status(404).send({ error: "Document not found" });

      const url = await getPresignedUrl(doc.storageKey, 900);
      return reply.send({ url, filename: doc.filename });
    },
  );

  // DELETE /v1/mitarbeitende/:staffId/documents/:id — Admin-only
  fastify.delete<{ Params: { staffId: string; id: string } }>(
    "/v1/mitarbeitende/:staffId/documents/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const isSelfService = (request.user as any).isSelfService === true;
      if (isSelfService) return reply.status(403).send({ error: "Forbidden" });

      const userRole = (request.user as any).role;
      if (userRole !== "admin") {
        return reply
          .status(403)
          .send({ error: "Nur Admins dürfen HR-Dokumente löschen" });
      }

      const { staffId, id } = request.params;

      const [doc] = await db
        .select()
        .from(staffDocuments)
        .where(
          and(
            eq(staffDocuments.id, id),
            eq(staffDocuments.tenantId, tenantId),
            eq(staffDocuments.staffId, staffId),
          ),
        )
        .limit(1);

      if (!doc) return reply.status(404).send({ error: "Document not found" });

      await deleteFile(doc.storageKey);
      await db
        .delete(staffDocuments)
        .where(
          and(eq(staffDocuments.id, id), eq(staffDocuments.tenantId, tenantId)),
        );

      return reply.status(204).send();
    },
  );
}
