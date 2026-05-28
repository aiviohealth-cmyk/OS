import type { FastifyInstance } from "fastify";
import { careTransitionSchema, careTransitionUpdateSchema } from "./schema.js";
import { CareTransitionsService } from "./service.js";
import { patients, equipmentChecklist } from "@aivio/db";
import { eq, and } from "drizzle-orm";
import { ZodError } from "zod";

export default async function careTransitionsRoutes(fastify: FastifyInstance) {
  const { db } = fastify;

  fastify.addHook("onRequest", fastify.authenticate);

  fastify.post(
    "/clients/:clientId/transitions",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            clientId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };
      const parsed = careTransitionSchema.safeParse({
        ...(request.body as Record<string, unknown>),
        clientId,
      });
      if (!parsed.success) {
        return reply.code(400).send({ error: "Validation failed", issues: parsed.error.issues });
      }
      const data = parsed.data;
      const service = new CareTransitionsService(tenantId);
      const transition = await service.create(
        data as unknown as Parameters<typeof service.create>[0]
      );

      // Auto-create 48h reassessment task if required
      if (data.reassessment48hRequired) {
        const { TasksService } = await import("../tasks/service.js");
        const tasksService = new TasksService(tenantId);

        try {
          await tasksService.create({
            type: "reassessment_48h",
            priority: "high",
            status: "pending",
            title: "48h Überprüfung: Übergang abgeschlossen",
            description:
              "Automatisch erstellte Aufgabe: Bitte überprüfen Sie den Patienten nach dem Übergang innerhalb von 48 Stunden.",
            clientId: transition.clientId,
            dueDate:
              transition.reassessment48hDeadline || new Date(Date.now() + 48 * 60 * 60 * 1000),
            metadata: JSON.stringify({
              transitionId: transition.id,
              autoCreated: true,
              createdAt: new Date().toISOString(),
            }),
          });
          fastify.log.info({ clientId: transition.clientId }, "Created 48h reassessment task");
        } catch (error) {
          fastify.log.error(
            { error, clientId: transition.clientId },
            "Failed to create 48h reassessment task"
          );
        }
      }

      return reply.code(201).send({ data: transition });
    }
  );

  fastify.post("/care-transitions", async (request, reply) => {
    const tenantId = (request.user as any).tenantId;
    const parsed = careTransitionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Validation failed", issues: parsed.error.issues });
    }
    const data = parsed.data;
    const service = new CareTransitionsService(tenantId);
    const transition = await service.create(
      data as unknown as Parameters<typeof service.create>[0]
    );

    // Auto-create 48h reassessment task if required
    if (data.reassessment48hRequired) {
      const { TasksService } = await import("../tasks/service.js");
      const tasksService = new TasksService(tenantId);

      try {
        await tasksService.create({
          type: "reassessment_48h",
          priority: "high",
          status: "pending",
          title: "48h Überprüfung: Übergang abgeschlossen",
          description:
            "Automatisch erstellte Aufgabe: Bitte überprüfen Sie den Patienten nach dem Übergang innerhalb von 48 Stunden.",
          clientId: transition.clientId,
          dueDate: transition.reassessment48hDeadline || new Date(Date.now() + 48 * 60 * 60 * 1000),
          metadata: JSON.stringify({
            transitionId: transition.id,
            autoCreated: true,
            createdAt: new Date().toISOString(),
          }),
        });
        fastify.log.info({ clientId: transition.clientId }, "Created 48h reassessment task");
      } catch (error) {
        fastify.log.error(
          { error, clientId: transition.clientId },
          "Failed to create 48h reassessment task"
        );
      }
    }

    return reply.code(201).send({ data: transition });
  });

  fastify.get(
    "/care-transitions/:id",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new CareTransitionsService(tenantId);
      const transition = await service.findById(id);
      if (!transition) {
        return reply.code(404).send({ error: "Transition not found" });
      }
      return reply.code(200).send({ data: transition });
    }
  );

  fastify.get(
    "/care-transitions/client/:clientId",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            clientId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };
      const service = new CareTransitionsService(tenantId);
      const transition = await service.findByClientId(clientId);
      if (!transition) {
        return reply.code(404).send({ error: "Transition not found for client" });
      }
      return reply.code(200).send({ data: transition });
    }
  );

  fastify.patch(
    "/care-transitions/:id",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const data = careTransitionUpdateSchema.parse(request.body);
      const service = new CareTransitionsService(tenantId);
      const transition = await service.update(id, data as any);
      if (!transition) {
        return reply.code(404).send({ error: "Transition not found" });
      }
      return reply.code(200).send({ data: transition });
    }
  );

  fastify.delete(
    "/care-transitions/:id",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new CareTransitionsService(tenantId);
      const deleted = await service.delete(id);
      if (!deleted) {
        return reply.code(404).send({ error: "Transition not found" });
      }
      return reply.code(204).send();
    }
  );

  // GET /clients/:clientId/hkp-status
  fastify.get(
    "/clients/:clientId/hkp-status",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            clientId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const { clientId } = request.params as { clientId: string };
      const tenantId = (request.user as any).tenantId;

      const client = await db.query.patients.findFirst({
        where: and(eq(patients.id, clientId), eq(patients.tenantId, tenantId)),
      });

      if (!client) {
        return reply.code(404).send({ error: "Client not found" });
      }

      const hkpStatus = client.hkpStatus || null;
      const hkpExpiryDate = client.hkpExpiryDate ? new Date(client.hkpExpiryDate) : null;

      let daysUntilExpiry: number | null = null;
      let status: "active" | "expired" | "expiring_soon" | "none" = "none";

      if (hkpExpiryDate) {
        const now = new Date();
        const diffTime = hkpExpiryDate.getTime() - now.getTime();
        daysUntilExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (daysUntilExpiry < 0) {
          status = "expired";
        } else if (daysUntilExpiry <= 14) {
          status = "expiring_soon";
        } else {
          status = "active";
        }
      }

      return reply.send({
        clientId,
        hkpStatus: status,
        hkpExpiryDate: hkpExpiryDate ? hkpExpiryDate.toISOString() : null,
        daysUntilExpiry: daysUntilExpiry !== null ? daysUntilExpiry : null,
      });
    }
  );

  // GET /clients/:clientId/equipment-checklist
  fastify.get(
    "/clients/:clientId/equipment-checklist",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            clientId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const { clientId } = request.params as { clientId: string };
      const tenantId = (request.user as any).tenantId;

      const checklist = await db
        .select()
        .from(equipmentChecklist)
        .where(
          and(eq(equipmentChecklist.clientId, clientId), eq(equipmentChecklist.tenantId, tenantId))
        );

      return reply.send({
        clientId,
        items: checklist.map((item) => ({
          id: item.id,
          equipmentType: item.equipmentType,
          status: item.status,
          notes: item.notes,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        })),
      });
    }
  );

  // PATCH /clients/:clientId/equipment-checklist
  fastify.patch(
    "/clients/:clientId/equipment-checklist",
    {
      schema: {
        params: {
          type: "object",
          properties: {
            clientId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const { clientId } = request.params as { clientId: string };
      const tenantId = (request.user as any).tenantId;
      const { items } = request.body as { items: any[] };

      const existing = await db
        .select()
        .from(equipmentChecklist)
        .where(
          and(eq(equipmentChecklist.clientId, clientId), eq(equipmentChecklist.tenantId, tenantId))
        );

      const updates = [];
      const inserts = [];

      for (const item of items) {
        const existingItem = existing.find((e) => e.equipmentType === item.equipmentType);
        if (existingItem) {
          updates.push(
            db
              .update(equipmentChecklist)
              .set({
                status: item.status,
                notes: item.notes || null,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(equipmentChecklist.id, existingItem.id),
                  eq(equipmentChecklist.tenantId, tenantId)
                )
              )
          );
        } else {
          inserts.push(
            db.insert(equipmentChecklist).values({
              tenantId,
              clientId,
              equipmentType: item.equipmentType,
              status: item.status,
              notes: item.notes || null,
            })
          );
        }
      }

      await Promise.all([...updates, ...inserts]);

      const updated = await db
        .select()
        .from(equipmentChecklist)
        .where(
          and(eq(equipmentChecklist.clientId, clientId), eq(equipmentChecklist.tenantId, tenantId))
        );

      return reply.send({
        clientId,
        items: updated.map((item) => ({
          id: item.id,
          equipmentType: item.equipmentType,
          status: item.status,
          notes: item.notes,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        })),
      });
    }
  );
}
