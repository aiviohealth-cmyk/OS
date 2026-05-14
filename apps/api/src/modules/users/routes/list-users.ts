import type { FastifyRequest, FastifyReply } from "fastify";
import { createTenantDb, users, eq, and, employeeSubTenants } from "@aivio/db";

export async function registerListUsersRoute(fastify: any) {
  fastify.get(
    "/api/v1/users",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      try {
        const db = await createTenantDb(tenantId);

        const allUsers = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            role: users.role,
            roles: users.roles,
          })
          .from(users)
          .where(and(eq(users.tenantId, tenantId)))
          .orderBy(users.createdAt);

        const result = await Promise.all(
          allUsers.map(async (u) => {
            let subTenantIds: string[] = [];
            try {
              const subTenantRows = await db
                .select({ subTenantId: employeeSubTenants.subTenantId })
                .from(employeeSubTenants)
                .where(eq(employeeSubTenants.employeeId, u.id));
              subTenantIds = subTenantRows.map((st) => st.subTenantId);
            } catch {
              // employee_sub_tenants may not be populated for all tenants
            }

            return {
              id: u.id,
              firstName: u.firstName,
              lastName: u.lastName,
              email: u.email ?? "",
              role: u.role,
              roles: u.roles,
              scopeLevel: "tenant" as const,
              subTenantIds,
            };
          })
        );

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch users";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
