import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { db, tasks, staff, eq, and } from "@orai/db";
import { randomUUID } from "node:crypto";

const CreateTaskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
  type: z.enum(["reassessment_48h", "hkp_alert", "general"]).default("general"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

const UpdateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
});

export async function registerTasksRoutes(fastify: any) {
  // GET /api/v1/tasks — list tasks for current tenant
  fastify.get(
    "/api/v1/tasks",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List tasks for current tenant",
        tags: ["Tasks"],
        querystring: {
          type: "object",
          properties: {
            status: { type: "string", enum: ["pending", "in_progress", "completed", "cancelled"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;
      const { status } = request.query as any;

      let whereClause: ReturnType<typeof eq> | ReturnType<typeof and>;
      if (status) {
        whereClause = and(eq(tasks.tenantId, tenantId), eq(tasks.status, status));
      } else {
        whereClause = eq(tasks.tenantId, tenantId);
      }

      const rows = await db
        .select({
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          dueDate: tasks.dueDate,
          status: tasks.status,
          type: tasks.type,
          priority: tasks.priority,
          assigneeId: tasks.assigneeId,
          createdAt: tasks.createdAt,
          updatedAt: tasks.updatedAt,
          assigneeFirstName: staff.firstName,
          assigneeLastName: staff.lastName,
        })
        .from(tasks)
        .leftJoin(staff, eq(tasks.assigneeId, staff.id))
        .where(whereClause)
        .orderBy(tasks.createdAt);

      return reply.send(rows);
    }
  );

  // POST /api/v1/tasks
  fastify.post(
    "/api/v1/tasks",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new task",
        tags: ["Tasks"],
        body: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string", minLength: 1, maxLength: 255 },
            description: { type: "string" },
            dueDate: { type: "string", format: "date-time" },
            assigneeId: { type: "string" },
            type: { type: "string", enum: ["reassessment_48h", "hkp_alert", "general"] },
            priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;
      const body = CreateTaskSchema.parse(request.body);

      if (body.assigneeId) {
        const [assignee] = await db
          .select({ id: staff.id })
          .from(staff)
          .where(and(eq(staff.id, body.assigneeId), eq(staff.tenantId, tenantId)));
        if (!assignee) {
          return reply.code(400).send({ error: "Assignee not found in tenant" });
        }
      }

      const [created] = await db
        .insert(tasks)
        .values({
          id: randomUUID(),
          tenantId,
          title: body.title,
          description: body.description,
          dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
          assigneeId: body.assigneeId,
          type: body.type,
          priority: body.priority,
          status: "pending",
        })
        .returning();

      return reply.code(201).send(created);
    }
  );

  // PATCH /api/v1/tasks/:id
  fastify.patch(
    "/api/v1/tasks/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a task",
        tags: ["Tasks"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;
      const { id } = request.params as { id: string };

      const [existing] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "Task not found" });

      const body = UpdateTaskSchema.parse(request.body);

      const [updated] = await db
        .update(tasks)
        .set({
          ...(body.title !== undefined && { title: body.title }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.dueDate !== undefined && {
            dueDate: body.dueDate ? new Date(body.dueDate) : null,
          }),
          ...(body.assigneeId !== undefined && { assigneeId: body.assigneeId }),
          ...(body.status !== undefined && { status: body.status }),
          ...(body.priority !== undefined && { priority: body.priority }),
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, id))
        .returning();

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/tasks/:id
  fastify.delete(
    "/api/v1/tasks/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete a task",
        tags: ["Tasks"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;
      const { id } = request.params as { id: string };

      const [existing] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "Task not found" });

      await db.delete(tasks).where(eq(tasks.id, id));
      return reply.code(204).send();
    }
  );

  // GET /api/v1/tasks/assignable-staff — list staff in tenant for assignment dropdown
  fastify.get(
    "/api/v1/tasks/assignable-staff",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List staff in tenant for task assignment",
        tags: ["Tasks"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;

      const rows = await db
        .select({
          id: staff.id,
          firstName: staff.firstName,
          lastName: staff.lastName,
        })
        .from(staff)
        .where(eq(staff.tenantId, tenantId));

      return reply.send(rows);
    }
  );
}
