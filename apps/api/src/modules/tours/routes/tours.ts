import { asTenantId, createTenantDb, type NewTour, type TenantId, type Tour, db } from "@orai/db";
import { tours as toursTable, vehicles, visits } from "@orai/db";
import { and, asc, desc, eq, lt } from "@orai/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { broadcast } from "../services/sse-broker.js";
import { toursService } from "../services/tours.js";
import { OrgAccessError, assertTenantAccess } from "../../../lib/org-access-policy.js";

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

export async function toursRoutes(fastify: FastifyInstance) {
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
            limit: { type: "integer", minimum: 1, maximum: 500, default: 100 },
            offset: { type: "integer", minimum: 0, default: 0 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const query = request.query as Record<string, unknown>;
      const limit = Math.min((query.limit as number) ?? 100, 500);
      const offset = Math.max((query.offset as number) ?? 0, 0);

      if (limit < 1 || offset < 0) {
        return reply.status(400).send({ error: "Invalid pagination parameters" });
      }

      const result = await toursService.listTours(tenantId, {
        date: query.date as string | undefined,
        staffId: query.staffId as string | undefined,
        status: query.status as Tour["status"] | undefined,
        limit,
        offset,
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const staffId = request.user.id as string | undefined;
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = request.user.sub as string;
        const tenantId = request.user.tenantId as TenantId;
        if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

        const params = request.params as { id: string };
        const result = await toursService.getTour(tenantId, params.id);
        if (!result) {
          // Check cross-tenant existence to return 403 instead of 404 for sibling-tenant access
          const [crossTenant] = await db
            .select({ tenantId: toursTable.tenantId })
            .from(toursTable)
            .where(eq(toursTable.id, params.id))
            .limit(1);

          if (crossTenant) {
            await assertTenantAccess(userId, crossTenant.tenantId);
          }

          return reply.status(404).send({ error: "Tour not found" });
        }

        return reply.send(result);
      } catch (error) {
        if (error instanceof OrgAccessError) {
          return reply.status(403).send({ error: { code: error.code, message: error.message } });
        }
        throw error;
      }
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createTourSchema.parse(request.body);
        const tour = await toursService.createTour(tenantId, data as Omit<NewTour, "tenantId">);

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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = updateTourSchema.parse(request.body);
        const params = request.params as { id: string };
        const tour = await toursService.updateTour(tenantId, params.id, data);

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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const params = request.params as { id: string };
        await toursService.deleteTour(tenantId, params.id);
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const params = request.params as { id: string };
      const tourId = params.id;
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const params = request.params as { id: string };
      const tourId = params.id;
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
            .set({ sortOrder: index, updatedAt: new Date() })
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
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user.tenantId as TenantId;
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
