import type { FastifyRequest, FastifyReply } from "fastify";
import { WoundDocumentationService } from "../services/wound-documentation.js";
import { uploadFile } from "../services/storage.js";
import {
  CreateWoundDocumentationSchema,
  UpdateWoundDocumentationSchema,
} from "../schemas/index.js";

export async function registerWoundDocumentationRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/wound-documentation",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new WoundDocumentationService(tenantId);
        const entries = await service.findByPatientId(patientId);

        return reply.code(200).send({ data: entries });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to list wound documentation",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/patients/:patientId/wound-documentation",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userId = (request.user as any).sub;
        const { patientId } = request.params as { patientId: string };

        const data = {
          ...CreateWoundDocumentationSchema.parse(request.body),
          patientId,
        };

        const service = new WoundDocumentationService(tenantId);
        const entry = await service.create(data, userId);

        return reply.code(201).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to create wound documentation",
          },
        });
      }
    },
  );

  fastify.get(
    "/api/v1/wound-documentation/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new WoundDocumentationService(tenantId);
        const entry = await service.findById(id);

        if (!entry) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Wound documentation not found",
            },
          });
        }

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "FETCH_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to fetch wound documentation",
          },
        });
      }
    },
  );

  fastify.patch(
    "/api/v1/wound-documentation/:id",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const data = UpdateWoundDocumentationSchema.parse(request.body);

        const service = new WoundDocumentationService(tenantId);
        const entry = await service.update(id, data);

        return reply.code(200).send({ data: entry });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to update wound documentation",
          },
        });
      }
    },
  );

  fastify.post(
    "/api/v1/wound-documentation/:id/photo",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const chunks: Buffer[] = [];
        await new Promise<void>((resolve, reject) => {
          request.raw.on("data", (c: Buffer) => chunks.push(c));
          request.raw.on("end", resolve);
          request.raw.on("error", reject);
        });
        const fileBuffer = Buffer.concat(chunks);

        const contentType = request.headers["content-type"] ?? "image/jpeg";
        const key = `wounds/${tenantId}/${id}/${Date.now()}.jpg`;

        await uploadFile(key, fileBuffer, contentType);

        const service = new WoundDocumentationService(tenantId);
        await service.savePhotoKey(id, key);

        return reply.code(200).send({ data: { photoStorageKey: key } });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "PHOTO_UPLOAD_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Failed to upload wound photo",
          },
        });
      }
    },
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
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to get photo URL";
        if (message.toLowerCase().includes("not found")) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "PHOTO_URL_ERROR",
            message,
          },
        });
      }
    },
  );
}
