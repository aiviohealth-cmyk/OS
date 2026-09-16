import { auditEvents, createTenantDb, eq, userRoleEnum, users } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const ROLES_ENUM_VALUES = userRoleEnum.enumValues as [string, ...string[]];

const UpdateRolesSchema = z.object({
  roles: z.array(z.enum(ROLES_ENUM_VALUES)).min(1),
});

export async function registerUpdateUserRolesRoute(fastify: any) {
  fastify.patch(
    "/api/v1/users/:id/roles",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update user roles (admin only)",
        tags: ["Users"],
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["roles"],
          properties: {
            roles: {
              type: "array",
              items: { type: "string" },
              minItems: 1,
            },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              userId: { type: "string" },
              roles: { type: "array", items: { type: "string" } },
              updatedAt: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      // Only admin can update roles
      if (user.role !== "admin") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Only admins can update user roles",
          },
        });
      }

      const { id: userId } = request.params as { id: string };

      try {
        const { roles } = UpdateRolesSchema.parse(request.body);
        const tenantId = user.tenantId;

        const db = await createTenantDb(tenantId);

        // Get current user data
        const [currentUser] = await db
          .select({
            roles: users.roles,
            firstName: users.firstName,
            lastName: users.lastName,
          })
          .from(users)
          .where(eq(users.id, userId));

        if (!currentUser) {
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
        }

        const oldRoles = currentUser.roles as string[];

        // Update roles
        const [updated] = await db
          .update(users)
          .set({ roles: roles as any, updatedAt: new Date() })
          .where(eq(users.id, userId))
          .returning({ updatedAt: users.updatedAt });

        // Audit log
        await db.insert(auditEvents).values({
          tenantId,
          entityType: "staff",
          entityId: userId,
          changedByUserId: user.id,
          action: "UPDATE",
          oldValues: { roles: oldRoles },
          newValues: { roles },
        });

        return reply.code(200).send({
          userId,
          roles,
          updatedAt: updated?.updatedAt,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const message = error instanceof Error ? error.message : "Failed to update roles";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
