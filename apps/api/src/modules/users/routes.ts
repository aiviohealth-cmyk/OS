import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { db, users, eq, and } from "@aivio/db";

const UpdateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  role: z
    .enum(["admin", "coordinator", "caregiver", "billing", "readonly"])
    .optional(),
  active: z.boolean().optional(),
});

function requireAdmin(reply: FastifyReply, role: string): boolean {
  if (role !== "admin") {
    reply
      .code(403)
      .send({ error: "Nur Admins können Nutzerverwaltung durchführen" });
    return false;
  }
  return true;
}

export async function registerUsersRoutes(fastify: any) {
  // GET /api/v1/users — list all users in tenant
  fastify.get(
    "/api/v1/users",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List all users in tenant (admin/coordinator only)",
        tags: ["Users"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, role } = request.user as any;

      if (role !== "admin" && role !== "coordinator") {
        return reply.code(403).send({ error: "Zugriff verweigert" });
      }

      const rows = await db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
          active: users.active,
          lastLoginAt: users.lastLoginAt,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.tenantId, tenantId))
        .orderBy(users.firstName);

      return reply.send(rows);
    },
  );

  // PATCH /api/v1/users/:id — update user (admin only)
  fastify.patch(
    "/api/v1/users/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update user role or active status (admin only)",
        tags: ["Users"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, role, id: callerId } = request.user as any;
      if (!requireAdmin(reply, role)) return;

      const { id } = request.params as { id: string };

      const [existing] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, id), eq(users.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "User not found" });

      // Admin cannot downgrade themselves
      if (id === callerId) {
        return reply
          .code(400)
          .send({ error: "Eigenes Konto kann nicht verändert werden" });
      }

      const body = UpdateUserSchema.parse(request.body);

      const [updated] = await db
        .update(users)
        .set({
          ...(body.firstName !== undefined && { firstName: body.firstName }),
          ...(body.lastName !== undefined && { lastName: body.lastName }),
          ...(body.role !== undefined && { role: body.role }),
          ...(body.active !== undefined && { active: body.active }),
          updatedAt: new Date(),
        } as any)
        .where(eq(users.id, id))
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
          active: users.active,
        });

      return reply.send(updated);
    },
  );

  // DELETE /api/v1/users/:id — deactivate user (admin only; soft delete)
  fastify.delete(
    "/api/v1/users/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Deactivate a user (admin only)",
        tags: ["Users"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, role, id: callerId } = request.user as any;
      if (!requireAdmin(reply, role)) return;

      const { id } = request.params as { id: string };

      if (id === callerId) {
        return reply
          .code(400)
          .send({ error: "Eigenes Konto kann nicht deaktiviert werden" });
      }

      const [existing] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, id), eq(users.tenantId, tenantId)));

      if (!existing) return reply.code(404).send({ error: "User not found" });

      await db
        .update(users)
        .set({ active: false, updatedAt: new Date() } as any)
        .where(eq(users.id, id));

      return reply.code(204).send();
    },
  );
}
