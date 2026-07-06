import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  type QualificationCreate,
  type QualificationUpdate,
  StaffQualificationsService,
} from "../services/staff-qualifications.js";
import { uploadFile } from "../../documentation/services/storage.js";

const QualificationCreateSchema = z.object({
  qualificationName: z.string().min(1).max(255),
  issuedAt: z.string().date().optional().nullable(),
  expiresAt: z.string().date().optional().nullable(),
  certificateStorageKey: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

const QualificationUpdateSchema = QualificationCreateSchema.partial();

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerStaffQualificationsRoutes(fastify: any) {
  // GET /api/v1/staff/:staffId/qualifications
  fastify.get(
    "/api/v1/staff/:staffId/qualifications",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new StaffQualificationsService(user.tenantId);
      const quals = await service.list(staffId);
      return reply.code(200).send({ data: quals });
    }
  );

  // POST /api/v1/staff/:staffId/qualifications
  fastify.post(
    "/api/v1/staff/:staffId/qualifications",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const data = QualificationCreateSchema.parse(request.body);
        const service = new StaffQualificationsService(user.tenantId);
        const qual = await service.create(staffId, data as QualificationCreate);
        return reply.code(201).send({ data: qual });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed",
          },
        });
      }
    }
  );

  // PATCH /api/v1/staff/:staffId/qualifications/:qualId
  fastify.patch(
    "/api/v1/staff/:staffId/qualifications/:qualId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId, qualId } = request.params as {
        staffId: string;
        qualId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const data = QualificationUpdateSchema.parse(request.body);
        const service = new StaffQualificationsService(user.tenantId);
        const qual = await service.update(qualId, staffId, data as QualificationUpdate);
        if (!qual) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Qualification not found" },
          });
        }
        return reply.code(200).send({ data: qual });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed",
          },
        });
      }
    }
  );

  // DELETE /api/v1/staff/:staffId/qualifications/:qualId
  fastify.delete(
    "/api/v1/staff/:staffId/qualifications/:qualId",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId, qualId } = request.params as {
        staffId: string;
        qualId: string;
      };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      const service = new StaffQualificationsService(user.tenantId);
      const qual = await service.delete(qualId, staffId);

      if (!qual) {
        return reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Qualification not found" },
        });
      }
      return reply.code(204).send();
    }
  );

  // POST /api/v1/staff/:staffId/qualifications/upload-certificate
  fastify.post(
    "/api/v1/staff/:staffId/qualifications/upload-certificate",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Insufficient role" } });
      }

      try {
        const data = await request.file();
        if (!data) {
          return reply.code(400).send({
            error: { code: "BAD_REQUEST", message: "No file uploaded" },
          });
        }

        const allowedTypes = [
          "application/pdf",
          "image/jpeg",
          "image/png",
          "image/jpg",
        ];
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
        const storageKey = `qualifications/${tenantId}/${staffId}/${Date.now()}_certificate.${fileExtension}`;

        await uploadFile(storageKey, buffer, data.mimetype);

        return reply.code(201).send({ certificateStorageKey: storageKey });
      } catch (error) {
        console.error("Error uploading certificate:", error);
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Upload failed",
          },
        });
      }
    }
  );

  // GET /api/v1/qualifications/expiring?days=30 — Admin-only
  fastify.get(
    "/api/v1/qualifications/expiring",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      if (user.role !== "admin" && user.role !== "coordinator") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Admin or coordinator required",
          },
        });
      }

      const { days = "30" } = request.query as { days?: string };
      const daysNum = Math.min(Math.max(Number.parseInt(days, 10) || 30, 1), 365);

      const service = new StaffQualificationsService(user.tenantId);
      const expiring = await service.listExpiring(daysNum);
      return reply.code(200).send({ data: expiring, meta: { days: daysNum } });
    }
  );
}
