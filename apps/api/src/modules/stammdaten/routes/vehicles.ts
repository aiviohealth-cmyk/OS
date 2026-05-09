import type { FastifyRequest, FastifyReply } from "fastify";
import { db, vehicles, eq } from "@aivio/db";

export async function registerVehicleRoutes(fastify: any) {
  // GET /api/v1/settings/tenant/vehicles — get all vehicles
  fastify.get(
    "/api/v1/settings/tenant/vehicles",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const result = await db.select().from(vehicles).where(eq(vehicles.tenantId, tenantId));

        return reply.send(result);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Laden" } });
      }
    }
  );

  // POST /api/v1/settings/tenant/vehicles — create new vehicle
  fastify.post(
    "/api/v1/settings/tenant/vehicles",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string", nullable: true },
            type: { type: "string", enum: ["pkw", "transporter", "fahrrad", "e-bike", "other"] },
            capacityPersons: { type: "integer", minimum: 1, default: 1 },
            notes: { type: "string", nullable: true },
            status: {
              type: "string",
              enum: ["active", "inactive", "in_maintenance"],
              default: "active",
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as {
          name: string;
          licensePlate?: string | null;
          type: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
          capacityPersons?: number;
          notes?: string | null;
          status?: "active" | "inactive" | "in_maintenance";
        };

        const [inserted] = await db
          .insert(vehicles)
          .values({
            tenantId,
            name: body.name,
            licensePlate: body.licensePlate,
            type: body.type,
            capacityPersons: body.capacityPersons ?? 1,
            notes: body.notes,
            status: body.status ?? "active",
          } as any)
          .returning();

        return reply.send(inserted);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // PUT /api/v1/settings/tenant/vehicles/:id — update vehicle
  fastify.put(
    "/api/v1/settings/tenant/vehicles/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string", nullable: true },
            type: { type: "string", enum: ["pkw", "transporter", "fahrrad", "e-bike", "other"] },
            capacityPersons: { type: "integer", minimum: 1 },
            notes: { type: "string", nullable: true },
            status: { type: "string", enum: ["active", "inactive", "in_maintenance"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = request.body as {
          name?: string;
          licensePlate?: string | null;
          type?: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
          capacityPersons?: number;
          notes?: string | null;
          status?: "active" | "inactive" | "in_maintenance";
        };

        const [existing] = await db
          .select({ id: vehicles.id })
          .from(vehicles)
          .where(eq(vehicles.id, id))
          .limit(1);

        if (!existing) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Fahrzeug nicht gefunden" } });
        }

        await db
          .update(vehicles)
          .set({ ...body, updatedAt: new Date() } as any)
          .where(eq(vehicles.id, id));

        const [updated] = await db.select().from(vehicles).where(eq(vehicles.id, id));

        return reply.send(updated);
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" } });
      }
    }
  );

  // DELETE /api/v1/settings/tenant/vehicles/:id — delete vehicle
  fastify.delete(
    "/api/v1/settings/tenant/vehicles/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const [existing] = await db
          .select({ id: vehicles.id })
          .from(vehicles)
          .where(eq(vehicles.id, id))
          .limit(1);

        if (!existing) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Fahrzeug nicht gefunden" } });
        }

        await db.delete(vehicles).where(eq(vehicles.id, id));
        return reply.send({ success: true });
      } catch (err) {
        return reply
          .code(500)
          .send({ error: { code: "SERVER_ERROR", message: "Fehler beim Löschen" } });
      }
    }
  );
}
