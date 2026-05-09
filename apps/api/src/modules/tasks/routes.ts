import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { db, tasks, users, eq, and } from "@aivio/db";
import { randomUUID } from "node:crypto";

const CreateTaskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  assigneeUserId: z.string().optional(),
});

const UpdateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional().nullable(),
  assigneeUserId: z.string().optional().nullable(),
  status: z.enum(["open", "done"]).optional(),
});

export async function registerTasksRoutes(fastify: any) {
  // GET /api/v1/tasks — list tasks for current tenant (split by view)
  fastify.get(
    "/api/v1/tasks",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "List tasks: inbox (assigned to me) + outbox (created by me)",
        tags: ["Tasks"],
        querystring: {
          type: "object",
          properties: {
            view: { type: "string", enum: ["inbox", "outbox", "all"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, id: userId } = request.user as any;
      const view = (request.query as any).view ?? "all";

      // biome-ignore lint/suspicious/noImplicitAnyLet: drizzle SQL condition type varies by branch
      let whereClause;
      if (view === "inbox") {
        whereClause = and(
          eq(tasks.tenantId, tenantId),
          eq(tasks.assigneeUserId, userId),
        );
      } else if (view === "outbox") {
        whereClause = and(
          eq(tasks.tenantId, tenantId),
          eq(tasks.createdByUserId, userId),
        );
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
          assigneeUserId: tasks.assigneeUserId,
          createdByUserId: tasks.createdByUserId,
          createdAt: tasks.createdAt,
          updatedAt: tasks.updatedAt,
          assigneeFirstName: users.firstName,
          assigneeLastName: users.lastName,
        })
        .from(tasks)
        .leftJoin(users, eq(tasks.assigneeUserId, users.id))
        .where(whereClause)
        .orderBy(tasks.createdAt);

      return reply.send(rows);
    },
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
            assigneeUserId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, id: userId } = request.user as any;
      const body = CreateTaskSchema.parse(request.body);

      // Verify assignee belongs to same tenant if provided
      if (body.assigneeUserId) {
        const [assignee] = await db
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.id, body.assigneeUserId),
              eq(users.tenantId, tenantId),
            ),
          );
        if (!assignee) {
          return reply
            .code(400)
            .send({ error: "Assignee not found in tenant" });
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
          assigneeUserId: body.assigneeUserId,
          createdByUserId: userId,
          status: "open",
        } as any)
        .returning();

      return reply.code(201).send(created);
    },
  );

  // PATCH /api/v1/tasks/:id
  fastify.patch(
    "/api/v1/tasks/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a task (owner or assignee only)",
        tags: ["Tasks"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, id: userId } = request.user as any;
      const { id } = request.params as { id: string };

      const [existing] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "Task not found" });

      // Only creator or assignee may update
      if (
        existing.createdByUserId !== userId &&
        existing.assigneeUserId !== userId
      ) {
        return reply
          .code(403)
          .send({ error: "Not authorized to update this task" });
      }

      const body = UpdateTaskSchema.parse(request.body);

      const [updated] = await db
        .update(tasks)
        .set({
          ...(body.title !== undefined && { title: body.title }),
          ...(body.description !== undefined && {
            description: body.description,
          }),
          ...(body.dueDate !== undefined && {
            dueDate: body.dueDate ? new Date(body.dueDate) : null,
          }),
          ...(body.assigneeUserId !== undefined && {
            assigneeUserId: body.assigneeUserId,
          }),
          ...(body.status !== undefined && { status: body.status }),
          updatedAt: new Date(),
        } as any)
        .where(eq(tasks.id, id))
        .returning();

      return reply.send(updated);
    },
  );

  // DELETE /api/v1/tasks/:id
  fastify.delete(
    "/api/v1/tasks/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete a task (creator only)",
        tags: ["Tasks"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, id: userId } = request.user as any;
      const { id } = request.params as { id: string };

      const [existing] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "Task not found" });
      if (existing.createdByUserId !== userId) {
        return reply
          .code(403)
          .send({ error: "Only the creator may delete a task" });
      }

      await db.delete(tasks).where(eq(tasks.id, id));
      return reply.code(204).send();
    },
  );

  // GET /api/v1/tasks/assignable-users — list users in tenant for assignment dropdown
  fastify.get(
    "/api/v1/tasks/assignable-users",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List users in tenant for task assignment",
        tags: ["Tasks"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId } = request.user as any;

      const rows = await db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
        })
        .from(users)
        .where(and(eq(users.tenantId, tenantId), eq(users.active, true)));

      return reply.send(rows);
    },
  );
}
