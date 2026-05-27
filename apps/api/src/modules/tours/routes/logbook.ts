import { and, db, desc, eq, sql, staff, vehicleLogbook, vehicles } from "@aivio/db";
import type { FastifyInstance } from "fastify";

const LOGBOOK_FIELDS = {
  id: vehicleLogbook.id,
  vehicleId: vehicleLogbook.vehicleId,
  vehicleName: vehicles.name,
  userId: vehicleLogbook.userId,
  userName: sql<string>`concat(${staff.firstName}, ' ', ${staff.lastName})`,
  reason: vehicleLogbook.reason,
  status: vehicleLogbook.status,
  startedAt: vehicleLogbook.startedAt,
  endedAt: vehicleLogbook.endedAt,
  startMileage: vehicleLogbook.startMileage,
  endMileage: vehicleLogbook.endMileage,
  notes: vehicleLogbook.notes,
  createdAt: vehicleLogbook.createdAt,
  updatedAt: vehicleLogbook.updatedAt,
};

export default async function logbookRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/api/v1/logbook",
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: "object",
          properties: {
            vehicleId: { type: "string" },
            userId: { type: "string" },
            startDate: { type: "string" },
            endDate: { type: "string" },
            status: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { vehicleId, userId, startDate, endDate, status } = request.query as {
        vehicleId?: string;
        userId?: string;
        startDate?: string;
        endDate?: string;
        status?: string;
      };

      const filters: any[] = [eq(vehicleLogbook.tenantId, tenantId)];

      if (vehicleId) filters.push(eq(vehicleLogbook.vehicleId, vehicleId));
      if (userId) filters.push(eq(vehicleLogbook.userId, userId));
      if (status) filters.push(eq(vehicleLogbook.status, status as any));
      if (startDate) filters.push(sql`${vehicleLogbook.startedAt} >= ${startDate}`);
      if (endDate) filters.push(sql`${vehicleLogbook.startedAt} <= ${endDate}`);

      const result = await db
        .select(LOGBOOK_FIELDS)
        .from(vehicleLogbook)
        .leftJoin(vehicles, eq(vehicleLogbook.vehicleId, vehicles.id))
        .leftJoin(staff, eq(vehicleLogbook.userId, staff.id))
        .where(and(...filters))
        .orderBy(desc(vehicleLogbook.startedAt));

      return reply.send(result);
    }
  );

  fastify.post(
    "/api/v1/logbook",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["vehicleId", "userId", "reason", "startedAt"],
          properties: {
            vehicleId: { type: "string" },
            userId: { type: "string" },
            tourId: { type: "string", nullable: true },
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
      const body = request.body as {
        vehicleId: string;
        userId: string;
        tourId?: string;
        reason: "tour" | "maintenance" | "private_use" | "other";
        startedAt: string;
        startMileage?: number;
        notes?: string;
      };

      const [created] = await db
        .insert(vehicleLogbook)
        .values({
          tenantId,
          vehicleId: body.vehicleId,
          userId: body.userId,
          reason: body.reason,
          startedAt: new Date(body.startedAt),
          ...(body.tourId !== undefined && { tourId: body.tourId }),
          ...(body.startMileage !== undefined && {
            startMileage: body.startMileage,
          }),
          ...(body.notes !== undefined && { notes: body.notes }),
        })
        .returning();

      return reply.code(201).send(created);
    }
  );

  fastify.patch(
    "/api/v1/logbook/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
        body: {
          type: "object",
          properties: {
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
        status?: "active" | "completed" | "cancelled";
        endedAt?: string;
        endMileage?: number;
        notes?: string | null;
      };

      const [updated] = await db
        .update(vehicleLogbook)
        .set({
          updatedAt: new Date(),
          ...(body.status !== undefined && { status: body.status }),
          ...(body.endedAt !== undefined && {
            endedAt: new Date(body.endedAt),
          }),
          ...(body.endMileage !== undefined && { endMileage: body.endMileage }),
          ...(body.notes !== undefined && { notes: body.notes }),
        })
        .where(and(eq(vehicleLogbook.id, id), eq(vehicleLogbook.tenantId, tenantId)))
        .returning();

      if (!updated)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Fahrtenbuch-Eintrag nicht gefunden",
          },
        });

      return reply.send(updated);
    }
  );

  fastify.delete(
    "/api/v1/logbook/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: { type: "object", properties: { id: { type: "string" } } },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };

      const deleted = await db
        .delete(vehicleLogbook)
        .where(and(eq(vehicleLogbook.id, id), eq(vehicleLogbook.tenantId, tenantId)))
        .returning();

      if (deleted.length === 0)
        return reply.code(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Fahrtenbuch-Eintrag nicht gefunden",
          },
        });

      return reply.code(204).send();
    }
  );
}
