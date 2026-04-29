// @ts-nocheck
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { toursService } from "../services/tours.js";
import { broadcast } from "../services/sse-broker.js";

const createTourSchema = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
});

const updateTourSchema = z.object({
  staffId: z.string().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
});

export async function toursRoutes(fastify: FastifyInstance) {
  // GET /v1/tours
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/tours",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List tours with optional filters",
        tags: ["Tours"],
        querystring: {
          type: "object",
          properties: {
            date: { type: "string", description: "YYYY-MM-DD" },
            staffId: { type: "string" },
            status: { type: "string", enum: ["draft", "scheduled", "in_progress", "completed"] },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await toursService.listTours(tenantId, {
        date: request.query.date,
        staffId: request.query.staffId,
        status: request.query.status as any,
        limit: request.query.limit ? parseInt(request.query.limit, 10) : 100,
        offset: request.query.offset ? parseInt(request.query.offset, 10) : 0,
      });

      return reply.send(result);
    }
  );

  // GET /v1/tours/today — must be registered before /:id to avoid route conflict
  fastify.get(
    "/v1/tours/today",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get today's tour for the authenticated staff member",
        tags: ["Tours"],
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const staffId = request.user?.id;
      const tour = await toursService.getTodayTour(tenantId, staffId);

      if (!tour) {
        return reply.status(404).send({ error: "No tour found for today" });
      }

      return reply.send({ tour, visits: [] });
    }
  );

  // GET /v1/tours/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/tours/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get tour detail with visits",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const tour = await toursService.getTour(tenantId, request.params.id);
      if (!tour) {
        return reply.status(404).send({ error: "Tour not found" });
      }

      // visits joined here once GRAAAAAA-337 (visits table) is available
      return reply.send({ tour, visits: [] });
    }
  );

  // POST /v1/tours
  fastify.post<{ Body: z.infer<typeof createTourSchema> }>(
    "/v1/tours",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new tour",
        tags: ["Tours"],
        body: {
          type: "object",
          required: ["staffId", "date"],
          properties: {
            staffId: { type: "string" },
            date: { type: "string", description: "YYYY-MM-DD" },
            status: { type: "string", enum: ["draft", "scheduled", "in_progress", "completed"] },
            notes: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createTourSchema.parse(request.body);
        const tour = await toursService.createTour(tenantId, data);

        broadcast(tenantId, { type: "tour:status_changed", data: { tour } });

        return reply.status(201).send(tour);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // PATCH /v1/tours/:id
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateTourSchema> }>(
    "/v1/tours/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a tour",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            staffId: { type: "string" },
            date: { type: "string" },
            status: { type: "string", enum: ["draft", "scheduled", "in_progress", "completed"] },
            notes: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = updateTourSchema.parse(request.body);
        const tour = await toursService.updateTour(tenantId, request.params.id, data);

        broadcast(tenantId, { type: "tour:status_changed", data: { tour } });

        return reply.send(tour);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Tour not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/tours/:id (soft delete)
  fastify.delete<{ Params: { id: string } }>(
    "/v1/tours/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Soft-delete a tour",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        await toursService.deleteTour(tenantId, request.params.id);
        return reply.status(204).send();
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Tour not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
