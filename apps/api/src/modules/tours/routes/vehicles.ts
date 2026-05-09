// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { db, vehicles, eq, and } from "@aivio/db";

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
    "/v1/vehicles",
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
                  enum: ["pkw", "transporter", "fahrrad", "e-bike", "other"],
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

      let statusFilter = undefined;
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
    },
  );

  fastify.post(
    "/v1/vehicles",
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
              enum: ["pkw", "transporter", "fahrrad", "e-bike", "other"],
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
        type: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
        capacityPersons?: number;
        notes?: string;
      };

      const [created] = await db
        .insert(vehicles)
        .values({ tenantId, ...body })
        .returning(VEHICLE_FIELDS);

      return reply.code(201).send(created);
    },
  );

  fastify.patch(
    "/v1/vehicles/:id",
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
              enum: ["pkw", "transporter", "fahrrad", "e-bike", "other"],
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
        type: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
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
        return reply
          .code(404)
          .send({
            error: { code: "NOT_FOUND", message: "Fahrzeug nicht gefunden" },
          });

      return reply.send(updated);
    },
  );
}
