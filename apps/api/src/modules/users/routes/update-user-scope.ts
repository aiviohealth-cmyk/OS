import { and, createTenantDb, employeeSubTenants, eq, users } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const UpdateUserScopeSchema = z.object({
  scopeLevel: z.enum(["group", "tenant", "sub_tenant"]).optional(),
  subTenantIds: z.array(z.string()).optional(),
});

export async function registerUpdateUserScopeRoute(fastify: any) {
  fastify.put(
    "/api/v1/users/:id/scope",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { id: userId } = request.params as { id: string };

      try {
        const body = UpdateUserScopeSchema.parse(request.body);
        const db = await createTenantDb(tenantId);

        const [existing] = await db
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1);

        if (!existing) {
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
        }

        if (body.subTenantIds !== undefined) {
          await db.delete(employeeSubTenants).where(eq(employeeSubTenants.employeeId, userId));

          if (body.subTenantIds.length > 0) {
            await db.insert(employeeSubTenants).values(
              body.subTenantIds.map((subTenantId) => ({
                employeeId: userId,
                subTenantId,
              }))
            );
          }
        }

        return reply.code(204).send();
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const message = error instanceof Error ? error.message : "Failed to update user scope";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
