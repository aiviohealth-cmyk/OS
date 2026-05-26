// @ts-nocheck
import type { FastifyInstance } from "fastify";
import {
  db,
  vehicles,
  vehicleLogbook,
  vehicleDriverAssignments,
  tours,
  staff,
  eq,
  and,
  desc,
} from "@aivio/db";

const VEHICLE_FIELDS = {
  id: vehicles.id,
  name: vehicles.name,
  licensePlate: vehicles.licensePlate,
  type: vehicles.type,
  status: vehicles.status,
  capacityPersons: vehicles.capacityPersons,
  notes: vehicles.notes,
};

export default async function vehiclesRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/api/v1/vehicles",
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: "object",
          properties: {
            status: { type: "string" },
          },
        },
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                licensePlate: { type: "string", nullable: true },
                type: {
                  type: "string",
                  enum: ["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"],
                },
                status: {
                  type: "string",
                  enum: ["active", "inactive", "in_maintenance"],
                },
                capacityPersons: { type: "number" },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { status } = request.query as { status?: string };
      const tenantId = (request.user as any).tenantId;

      let statusFilter: "active" | "inactive" | "in_maintenance" | undefined;
      if (status) {
        statusFilter = status as "active" | "inactive" | "in_maintenance";
      }

      const filters = [eq(vehicles.tenantId, tenantId)];
      if (statusFilter) {
        filters.push(eq(vehicles.status, statusFilter));
      }

      const result = await db
        .select(VEHICLE_FIELDS)
        .from(vehicles)
        .where(and(...filters));

      return reply.send(result);
    }
  );

  fastify.post(
    "/api/v1/vehicles",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string", nullable: true },
            type: {
              type: "string",
              enum: ["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"],
            },
            capacityPersons: { type: "number", default: 1 },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const body = request.body as {
        name: string;
        licensePlate?: string;
        type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
        capacityPersons?: number;
        notes?: string;
      };

      const [created] = await db
        .insert(vehicles)
        .values({ tenantId, ...body })
        .returning(VEHICLE_FIELDS);

      return reply.code(201).send(created);
    }
  );

  fastify.patch(
    "/api/v1/vehicles/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        body: {
          type: "object",
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string", nullable: true },
            type: {
              type: "string",
              enum: ["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"],
            },
            status: {
              type: "string",
              enum: ["active", "inactive", "in_maintenance"],
            },
            capacityPersons: { type: "number" },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const body = request.body as Partial<{
        name: string;
        licensePlate: string | null;
        type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
        status: "active" | "inactive" | "in_maintenance";
        capacityPersons: number;
        notes: string | null;
      }>;

      const [updated] = await db
        .update(vehicles)
        .set({ ...body, updatedAt: new Date() })
        .where(and(eq(vehicles.id, id), eq(vehicles.tenantId, tenantId)))
        .returning(VEHICLE_FIELDS);

      if (!updated)
        return reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Fahrzeug nicht gefunden" },
        });

      return reply.send(updated);
    }
  );

  fastify.get(
    "/api/v1/vehicles/:id/logbook",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                vehicleId: { type: "string" },
                userId: { type: "string" },
                reason: {
                  type: "string",
                  enum: ["tour", "maintenance", "private_use", "other"],
                },
                status: {
                  type: "string",
                  enum: ["active", "completed", "cancelled"],
                },
                startedAt: { type: "string" },
                endedAt: { type: "string", nullable: true },
                startMileage: { type: "number", nullable: true },
                endMileage: { type: "number", nullable: true },
                notes: { type: "string", nullable: true },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };

      const result = await db
        .select()
        .from(vehicleLogbook)
        .where(and(eq(vehicleLogbook.vehicleId, id), eq(vehicleLogbook.tenantId, tenantId)));

      return reply.send(result);
    }
  );

  fastify.post(
    "/api/v1/vehicles/:id/logbook",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        body: {
          type: "object",
          required: ["userId", "reason", "startedAt"],
          properties: {
            userId: { type: "string" },
            reason: {
              type: "string",
              enum: ["tour", "maintenance", "private_use", "other"],
            },
            startedAt: { type: "string" },
            startMileage: { type: "number" },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const body = request.body as {
        userId: string;
        reason: "tour" | "maintenance" | "private_use" | "other";
        startedAt: string;
        startMileage?: number;
        notes?: string;
      };

      const [created] = await db
        .insert(vehicleLogbook)
        .values({ tenantId, vehicleId: id, ...body })
        .returning();

      return reply.code(201).send(created);
    }
  );

  fastify.patch(
    "/api/v1/vehicles/:id/logbook",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        body: {
          type: "object",
          properties: {
            logbookId: { type: "string" },
            status: {
              type: "string",
              enum: ["active", "completed", "cancelled"],
            },
            endedAt: { type: "string" },
            endMileage: { type: "number" },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const body = request.body as {
        logbookId: string;
        status?: "active" | "completed" | "cancelled";
        endedAt?: string;
        endMileage?: number;
        notes?: string | null;
      };

      const { logbookId, ...updateData } = body;

      const [updated] = await db
        .update(vehicleLogbook)
        .set({ ...updateData, updatedAt: new Date() })
        .where(
          and(
            eq(vehicleLogbook.id, logbookId),
            eq(vehicleLogbook.vehicleId, id),
            eq(vehicleLogbook.tenantId, tenantId)
          )
        )
        .returning();

      if (!updated)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Logbuch-Eintrag nicht gefunden",
          },
        });

      return reply.send(updated);
    }
  );

  fastify.delete(
    "/api/v1/vehicles/:id/logbook/:logbookId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            logbookId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id, logbookId } = request.params as {
        id: string;
        logbookId: string;
      };

      const deleted = await db
        .delete(vehicleLogbook)
        .where(
          and(
            eq(vehicleLogbook.id, logbookId),
            eq(vehicleLogbook.vehicleId, id),
            eq(vehicleLogbook.tenantId, tenantId)
          )
        )
        .returning();

      if (deleted.length === 0)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Logbuch-Eintrag nicht gefunden",
          },
        });

      return reply.code(204).send();
    }
  );

  fastify.get(
    "/api/v1/vehicles/:id/drivers",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                vehicleId: { type: "string" },
                userId: { type: "string" },
                status: { type: "string", enum: ["active", "inactive"] },
                validFrom: { type: "string" },
                validTo: { type: "string", nullable: true },
                notes: { type: "string", nullable: true },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };

      const result = await db
        .select()
        .from(vehicleDriverAssignments)
        .where(
          and(
            eq(vehicleDriverAssignments.vehicleId, id),
            eq(vehicleDriverAssignments.tenantId, tenantId)
          )
        );

      return reply.send(result);
    }
  );

  fastify.post(
    "/api/v1/vehicles/:id/drivers",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        body: {
          type: "object",
          required: ["userId", "validFrom"],
          properties: {
            userId: { type: "string" },
            validFrom: { type: "string" },
            validTo: { type: "string", nullable: true },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const body = request.body as {
        userId: string;
        validFrom: string;
        validTo?: string;
        notes?: string;
      };

      const [created] = await db
        .insert(vehicleDriverAssignments)
        .values({ tenantId, vehicleId: id, ...body })
        .returning();

      return reply.code(201).send(created);
    }
  );

  fastify.patch(
    "/api/v1/vehicles/:id/drivers/:assignmentId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            assignmentId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            status: { type: "string", enum: ["active", "inactive"] },
            validTo: { type: "string" },
            notes: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id, assignmentId } = request.params as {
        id: string;
        assignmentId: string;
      };
      const body = request.body as {
        status?: "active" | "inactive";
        validTo?: string;
        notes?: string | null;
      };

      const [updated] = await db
        .update(vehicleDriverAssignments)
        .set({ ...body, updatedAt: new Date() })
        .where(
          and(
            eq(vehicleDriverAssignments.id, assignmentId),
            eq(vehicleDriverAssignments.vehicleId, id),
            eq(vehicleDriverAssignments.tenantId, tenantId)
          )
        )
        .returning();

      if (!updated)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Fahrer-Zuordnung nicht gefunden",
          },
        });

      return reply.send(updated);
    }
  );

  fastify.delete(
    "/api/v1/vehicles/:id/drivers/:assignmentId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            assignmentId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id, assignmentId } = request.params as {
        id: string;
        assignmentId: string;
      };

      const deleted = await db
        .delete(vehicleDriverAssignments)
        .where(
          and(
            eq(vehicleDriverAssignments.id, assignmentId),
            eq(vehicleDriverAssignments.vehicleId, id),
            eq(vehicleDriverAssignments.tenantId, tenantId)
          )
        )
        .returning();

      if (deleted.length === 0)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Fahrer-Zuordnung nicht gefunden",
          },
        });

      return reply.code(204).send();
    }
  );

  fastify.get(
    "/api/v1/vehicles/:id/tour-history",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get tour history for a specific vehicle",
        tags: ["Vehicles"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                tourId: { type: "string" },
                tourName: { type: "string" },
                date: { type: "string" },
                driverName: { type: "string" },
                driverId: { type: "string" },
                startMileage: { type: "number", nullable: true },
                endMileage: { type: "number", nullable: true },
                km: { type: "number", nullable: true },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id: vehicleId } = request.params as { id: string };

      const result = await db
        .select({
          tourId: tours.id,
          date: tours.date,
          driverName: staff.name,
          driverId: staff.id,
          startMileage: vehicleLogbook.startMileage,
          endMileage: vehicleLogbook.endMileage,
        })
        .from(tours)
        .leftJoin(vehicleLogbook, eq(tours.id, vehicleLogbook.tourId))
        .leftJoin(staff, eq(tours.staffId, staff.id))
        .where(and(eq(tours.vehicleId, vehicleId), eq(tours.tenantId, tenantId)))
        .orderBy(desc(tours.date));

      const tourHistory = result.map((row) => ({
        tourId: row.tourId,
        tourName: `Tour ${row.date}`,
        date: row.date,
        driverName: row.driverName,
        driverId: row.driverId,
        startMileage: row.startMileage,
        endMileage: row.endMileage,
        km: row.endMileage && row.startMileage ? row.endMileage - row.startMileage : null,
      }));

      return reply.send(tourHistory);
    }
  );
}
