// @ts-nocheck
import { z } from "zod";
import { autoAssignService } from "../services/auto-assign.js";
import { broadcast } from "../services/sse-broker.js";

const previewBody = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
});

export async function autoAssignRoutes(fastify: any) {
  // POST /v1/tours/auto-assign/preview — run VRP optimizer and return a draft proposal
  fastify.post(
    "/v1/tours/auto-assign/preview",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Run KI-Vollautomatisierung: compute optimal assignment of all unassigned visits " +
          "to tours for the given date. Returns a draft with proposals and expected " +
          "Deckungsbeitrag. The draft expires in 30 minutes. " +
          "Accept with POST /v1/tours/auto-assign/{draftId}/accept or " +
          "discard with DELETE /v1/tours/auto-assign/{draftId}.",
        tags: ["Tours"],
        body: {
          type: "object",
          required: ["date"],
          properties: {
            date: { type: "string", description: "YYYY-MM-DD" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { date } = previewBody.parse(request.body);
        const draft = await autoAssignService.buildPreview(tenantId, date);
        return reply.status(201).send(draft);
      } catch (err) {
        return reply.status(400).send({ error: String(err) });
      }
    },
  );

  // GET /v1/tours/auto-assign/:draftId — get an existing draft
  fastify.get(
    "/v1/tours/auto-assign/:draftId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get an existing auto-assign draft by ID.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { draftId: { type: "string" } },
          required: ["draftId"],
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const draft = await autoAssignService.getDraft(
        tenantId,
        request.params.draftId,
      );
      if (!draft) return reply.status(404).send({ error: "Draft not found" });

      if (new Date() > new Date(draft.expiresAt)) {
        return reply.status(410).send({ error: "Draft has expired" });
      }

      return reply.send(draft);
    },
  );

  // POST /v1/tours/auto-assign/:draftId/accept — apply draft to visits table
  fastify.post(
    "/v1/tours/auto-assign/:draftId/accept",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Accept an auto-assign draft: writes all proposed visit-tour assignments " +
          "to the database. Broadcasts visit:assigned events for each change.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { draftId: { type: "string" } },
          required: ["draftId"],
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const result = await autoAssignService.applyDraft(
          tenantId,
          request.params.draftId,
        );

        // Broadcast one bulk event
        broadcast(tenantId, {
          type: "tour:auto_assign_applied",
          data: {
            updatedCount: result.updatedCount,
            proposals: result.proposals,
          },
        });

        return reply.send({
          updatedCount: result.updatedCount,
          assignments: result.proposals,
        });
      } catch (err) {
        const msg = (err as Error).message;
        if (msg.includes("not found")) {
          return reply.status(404).send({ error: "Draft not found" });
        }
        if (msg.includes("expired")) {
          return reply.status(410).send({ error: "Draft has expired" });
        }
        return reply.status(400).send({ error: msg });
      }
    },
  );

  // DELETE /v1/tours/auto-assign/:draftId — discard draft without applying
  fastify.delete(
    "/v1/tours/auto-assign/:draftId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Discard an auto-assign draft without applying it.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { draftId: { type: "string" } },
          required: ["draftId"],
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      await autoAssignService.discardDraft(tenantId, request.params.draftId);
      return reply.status(204).send();
    },
  );
}
