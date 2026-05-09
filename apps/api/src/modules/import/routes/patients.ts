import type { FastifyRequest, FastifyReply } from "fastify";
import { ImportService } from "../services/import-service.js";

export async function registerPatientImportRoutes(fastify: any) {
  // POST /api/v1/import/patients/upload
  fastify.post(
    "/api/v1/import/patients/upload",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Upload a CSV or XLS file to start a patient import session",
        tags: ["Import"],
        consumes: ["multipart/form-data"],
        response: {
          200: {
            type: "object",
            properties: {
              sessionId: { type: "string" },
              suggestedMapping: { type: "object" },
              headers: { type: "array", items: { type: "string" } },
              rowCount: { type: "number" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = await (request as any).file();
        if (!data) {
          return reply
            .code(400)
            .send({
              error: { code: "NO_FILE", message: "Keine Datei hochgeladen" },
            });
        }

        const chunks: Buffer[] = [];
        for await (const chunk of data.file) {
          chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks);
        const fileName: string = data.filename ?? "import";

        const svc = new ImportService(tenantId);
        const result = await svc.uploadFile(buffer, fileName);

        return reply.code(200).send(result);
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPLOAD_ERROR",
            message:
              error instanceof Error ? error.message : "Upload fehlgeschlagen",
          },
        });
      }
    },
  );

  // GET /api/v1/import/patients/:importId
  fastify.get(
    "/api/v1/import/patients/:importId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a patient import session",
        tags: ["Import"],
        params: {
          type: "object",
          properties: { importId: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { importId } = request.params as { importId: string };

        const svc = new ImportService(tenantId);
        const session = await svc.getSession(importId);

        if (!session) {
          return reply
            .code(404)
            .send({
              error: { code: "NOT_FOUND", message: "Session nicht gefunden" },
            });
        }

        return reply.code(200).send({ data: session });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Fehler beim Laden der Session",
          },
        });
      }
    },
  );

  // GET /api/v1/import/patients/:importId/rows
  fastify.get(
    "/api/v1/import/patients/:importId/rows",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get rows for a patient import session",
        tags: ["Import"],
        params: {
          type: "object",
          properties: { importId: { type: "string" } },
        },
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 100 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { importId } = request.params as { importId: string };
        const { page = 1, limit = 100 } = request.query as {
          page?: number;
          limit?: number;
        };

        const svc = new ImportService(tenantId);
        const result = await svc.getRows(importId, page, limit);

        return reply
          .code(200)
          .send({
            data: result.rows,
            meta: { total: result.total, page, limit },
          });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ROWS_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Fehler beim Laden der Zeilen",
          },
        });
      }
    },
  );

  // PATCH /api/v1/import/patients/:importId/mapping
  fastify.patch(
    "/api/v1/import/patients/:importId/mapping",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update column mapping for a patient import session",
        tags: ["Import"],
        params: {
          type: "object",
          properties: { importId: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { importId } = request.params as { importId: string };
        const body = request.body as { columnMapping: Record<string, string> };

        if (!body.columnMapping || typeof body.columnMapping !== "object") {
          return reply
            .code(400)
            .send({
              error: {
                code: "INVALID_MAPPING",
                message: "columnMapping fehlt",
              },
            });
        }

        const svc = new ImportService(tenantId);
        const updated = await svc.updateMapping(importId, body.columnMapping);

        if (!updated) {
          return reply
            .code(404)
            .send({
              error: { code: "NOT_FOUND", message: "Session nicht gefunden" },
            });
        }

        return reply.code(200).send({ data: updated });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "MAPPING_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Mapping-Update fehlgeschlagen",
          },
        });
      }
    },
  );

  // POST /api/v1/import/patients/:importId/confirm
  fastify.post(
    "/api/v1/import/patients/:importId/confirm",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Confirm and execute a patient import session",
        tags: ["Import"],
        params: {
          type: "object",
          properties: { importId: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["kostentraegerId"],
          properties: { kostentraegerId: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { importId } = request.params as { importId: string };
        const { kostentraegerId } = request.body as { kostentraegerId: string };

        if (!kostentraegerId) {
          return reply
            .code(400)
            .send({
              error: {
                code: "MISSING_FIELD",
                message: "kostentraegerId fehlt",
              },
            });
        }

        const svc = new ImportService(tenantId);
        const result = await svc.confirmImport(importId, kostentraegerId);

        return reply.code(200).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CONFIRM_ERROR",
            message:
              error instanceof Error ? error.message : "Import fehlgeschlagen",
          },
        });
      }
    },
  );

  // POST /api/v1/import/patients/:importId/cancel
  fastify.post(
    "/api/v1/import/patients/:importId/cancel",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Cancel a patient import session",
        tags: ["Import"],
        params: {
          type: "object",
          properties: { importId: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { importId } = request.params as { importId: string };

        const svc = new ImportService(tenantId);
        const updated = await svc.cancelImport(importId);

        if (!updated) {
          return reply
            .code(404)
            .send({
              error: { code: "NOT_FOUND", message: "Session nicht gefunden" },
            });
        }

        return reply.code(200).send({ data: updated });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CANCEL_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Abbrechen fehlgeschlagen",
          },
        });
      }
    },
  );
}
