import { asTenantId, createTenantDb } from "@aivio/db";
import { tours, vehicles, visits } from "@aivio/db";
import { and, asc, desc, eq, lt } from "@aivio/db";
// @ts-nocheck
import { z } from "zod";
import { broadcast } from "../services/sse-broker.js";
import { toursService } from "../services/tours.js";

const createTourSchema = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
  vehicleId: z.string().optional(),
});

const updateTourSchema = z.object({
  staffId: z.string().min(1).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
  vehicleId: z.string().optional(),
});

const reorderVisitsSchema = z.object({
  visitIds: z.array(z.string().uuid()).min(1),
});

export async function toursRoutes(fastify: any) {
  // GET /v1/tours
  fastify.get(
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
            status: {
              type: "string",
              enum: ["draft", "scheduled", "in_progress", "completed"],
            },
            limit: { type: "integer", minimum: 1, maximum: 1000, default: 100 },
            offset: { type: "integer", minimum: 0, default: 0 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await toursService.listTours(tenantId, {
        date: request.query.date,
        staffId: request.query.staffId,
        status: request.query.status,
        limit: request.query.limit ?? 100,
        offset: request.query.offset ?? 0,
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
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const staffId = (request.user as any)?.id;
      const result = await toursService.getTodayTour(tenantId, staffId);

      if (!result) {
        return reply.status(404).send({ error: "No tour found for today" });
      }

      return reply.send(result);
    }
  );

  // GET /v1/tours/:id
  fastify.get(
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
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await toursService.getTour(tenantId, request.params.id);
      if (!result) {
        return reply.status(404).send({ error: "Tour not found" });
      }

      return reply.send(result);
    }
  );

  // POST /v1/tours
  fastify.post(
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
            status: {
              type: "string",
              enum: ["draft", "scheduled", "in_progress", "completed"],
            },
            notes: { type: "string" },
            vehicleId: {
              type: "string",
              description: "Optional vehicle assignment",
            },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createTourSchema.parse(request.body);
        const tour = await toursService.createTour(tenantId, data as any);

        broadcast(tenantId, { type: "tour:status_changed", data: { tour } });

        return reply.status(201).send(tour);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // PATCH /v1/tours/:id
  fastify.patch(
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
            status: {
              type: "string",
              enum: ["draft", "scheduled", "in_progress", "completed"],
            },
            notes: { type: "string" },
            vehicleId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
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
  fastify.delete(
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
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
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

  // GET /v1/tours/:id/visits — convenience alias for visits belonging to a tour
  fastify.get(
    "/v1/tours/:id/visits",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List all visits for a tour, ordered by sort_order then scheduled_at",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const tourId = request.params.id;
      const db = await createTenantDb(asTenantId(tenantId));

      const tourVisits = await db
        .select()
        .from(visits)
        .where(and(eq(visits.tourId, tourId), eq(visits.tenantId, tenantId)))
        .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

      return reply.send(tourVisits);
    }
  );

  // PUT /v1/tours/:id/visits/reorder — reorder visits within a tour via sort_order
  fastify.put(
    "/v1/tours/:id/visits/reorder",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Reorder visits in a tour. visitIds is the desired ordered array of visit IDs.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["visitIds"],
          properties: {
            visitIds: { type: "array", items: { type: "string" }, minItems: 1 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const tourId = request.params.id;
      let data: { visitIds: string[] };
      try {
        data = reorderVisitsSchema.parse(request.body) as {
          visitIds: string[];
        };
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }

      const db = await createTenantDb(asTenantId(tenantId));

      // Update sortOrder for each visit in the requested sequence
      await Promise.all(
        data.visitIds.map((visitId, index) =>
          db
            .update(visits)
            .set({ sortOrder: index, updatedAt: new Date() } as any)
            .where(
              and(eq(visits.id, visitId), eq(visits.tourId, tourId), eq(visits.tenantId, tenantId))
            )
        )
      );

      const reorderedVisits = await db
        .select()
        .from(visits)
        .where(and(eq(visits.tourId, tourId), eq(visits.tenantId, tenantId)))
        .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

      broadcast(tenantId, {
        type: "tour:reordered",
        data: { tourId, visits: reorderedVisits },
      });

      return reply.send(reorderedVisits);
    }
  );

  // GET /v1/tours/previous-vehicle/:staffId/:date — get vehicle from previous day's tour
  fastify.get(
    "/v1/tours/previous-vehicle/:staffId/:date",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get vehicle from previous day's tour for a staff member",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: {
            staffId: { type: "string" },
            date: { type: "string", description: "YYYY-MM-DD" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, date } = request.params as {
        staffId: string;
        date: string;
      };

      try {
        const db = await createTenantDb(asTenantId(tenantId));

        // Find the most recent tour before the given date for this staff member
        const previousTour = await db
          .select()
          .from(tours)
          .where(
            and(
              eq(tours.staffId, staffId),
              eq(tours.tenantId, tenantId),
              lt(tours.date, date),
              eq(tours.deletedAt, null)
            )
          )
          .orderBy(desc(tours.date))
          .limit(1);

        if (!previousTour || previousTour.length === 0 || !previousTour[0]?.vehicleId) {
          return reply.status(404).send({ error: "No vehicle found for previous day" });
        }

        const vehicleId = previousTour[0].vehicleId;

        // Fetch the vehicle details
        const vehicle = await db
          .select()
          .from(vehicles)
          .where(and(eq(vehicles.id, vehicleId), eq(vehicles.tenantId, tenantId)))
          .limit(1);

        if (!vehicle || vehicle.length === 0) {
          return reply.status(404).send({ error: "Vehicle not found" });
        }

        return reply.send(vehicle[0]);
      } catch (error) {
        return reply.status(500).send({ error: String(error) });
      }
    }
  );
}
