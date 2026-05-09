// @ts-nocheck
import { z } from "zod";
import { tourVersionsService } from "../services/tour-versions.js";
import { broadcast } from "../services/sse-broker.js";

const saveDraftBody = z.object({
  comment: z.string().max(500).optional(),
});

const releaseBody = z.object({
  comment: z.string().max(500).optional(),
});

export async function tourVersionsRoutes(fastify: any) {
  // GET /v1/tours/:id/versions — list last 10 versions (lightweight, no snapshot body)
  fastify.get(
    "/v1/tours/:id/versions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "List the last 10 saved versions of a tour (Entwurfshistorie). Does not include full visits_snapshot.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        querystring: {
          type: "object",
          properties: {
            limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const versions = await tourVersionsService.listVersions(
        tenantId,
        request.params.id,
        request.query.limit ?? 10,
      );
      return reply.send(versions);
    },
  );

  // GET /v1/tours/:id/versions/:versionId — get full version including visits snapshot
  fastify.get(
    "/v1/tours/:id/versions/:versionId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Get a specific tour version including its full visits snapshot.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            versionId: { type: "string" },
          },
          required: ["id", "versionId"],
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const version = await tourVersionsService.getVersion(
        tenantId,
        request.params.id,
        request.params.versionId,
      );
      if (!version)
        return reply.status(404).send({ error: "Version not found" });
      return reply.send(version);
    },
  );

  // POST /v1/tours/:id/versions — save current state as a new draft version
  fastify.post(
    "/v1/tours/:id/versions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Save the current tour state as a new draft version (Entwurf speichern). Optional comment.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: {
          type: "object",
          properties: {
            comment: { type: "string", maxLength: 500 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { comment } = saveDraftBody.parse(request.body ?? {});
        const version = await tourVersionsService.saveDraft(
          tenantId,
          request.params.id,
          comment,
        );
        return reply.status(201).send(version);
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Tour not found" });
        }
        return reply.status(400).send({ error: String(err) });
      }
    },
  );

  // POST /v1/tours/:id/release — release tour (Pfleger sehen die Tour), creates new draft version
  fastify.post(
    "/v1/tours/:id/release",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Release a tour: publishes current state to nurses (status → scheduled), " +
          "creates a released version record, and auto-creates a new draft version. " +
          "Returns { version, nextDraftVersion }.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: {
          type: "object",
          properties: {
            comment: { type: "string", maxLength: 500 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { comment } = releaseBody.parse(request.body ?? {});
        const result = await tourVersionsService.releaseTour(
          tenantId,
          request.params.id,
          comment,
        );

        broadcast(tenantId, {
          type: "tour:released",
          data: {
            tourId: request.params.id,
            version: result.version,
          },
        });

        return reply.status(200).send(result);
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Tour not found" });
        }
        return reply.status(400).send({ error: String(err) });
      }
    },
  );
}
