import type { FastifyRequest, FastifyReply } from "fastify";
import { createTenantDb, users, eq, and, employeeSubTenants, staff as staffTable } from "@aivio/db";

export async function registerListUsersRoute(fastify: any) {
  fastify.get(
    "/api/v1/users",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      try {
        const db = await createTenantDb(tenantId);
        const query = request.query as any;
        const subTenantId = query?.subTenantId;

        const conditions: any[] = [eq(users.tenantId, tenantId)];
        if (subTenantId) {
          conditions.push(eq(users.subTenantId, subTenantId));
        }

        const allUsers = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            role: users.role,
            roles: users.roles,
            subTenantId: users.subTenantId,
          })
          .from(users)
          .where(and(...conditions))
          .orderBy(users.createdAt);

        const result = await Promise.all(
          allUsers.map(async (u) => {
            let subTenantIds: string[] = [];
            let staffData: {
              primaryQualification?: string | null;
              driverLicenseClass?: string | null;
              homeLatitude?: number | null;
              homeLongitude?: number | null;
              languages?: string[] | null;
            } = {};

            try {
              const subTenantRows = await db
                .select({ subTenantId: employeeSubTenants.subTenantId })
                .from(employeeSubTenants)
                .where(eq(employeeSubTenants.employeeId, u.id));
              subTenantIds = subTenantRows.map((st) => st.subTenantId);
            } catch {
              // employee_sub_tenants may not be populated for all tenants
            }

            try {
              const staffRows: any[] = await db
                .select({
                  primaryQualification: (staffTable as any).primaryQualification,
                  driverLicenseClass: (staffTable as any).driverLicenseClass,
                  homeLatitude: (staffTable as any).homeLatitude,
                  homeLongitude: (staffTable as any).homeLongitude,
                  languages: (staffTable as any).languages,
                })
                .from(staffTable as any)
                .where(eq((staffTable as any).userId, u.id));
              if (staffRows.length > 0) {
                const s = staffRows[0];
                staffData = {
                  primaryQualification: s.primaryQualification,
                  driverLicenseClass: s.driverLicenseClass,
                  homeLatitude: s.homeLatitude,
                  homeLongitude: s.homeLongitude,
                  languages: s.languages,
                };
              }
            } catch {
              // staff table may not be populated for all users
            }

            return {
              id: u.id,
              firstName: u.firstName,
              lastName: u.lastName,
              email: u.email ?? "",
              role: u.role,
              roles: u.roles,
              scopeLevel: subTenantId ? ("subTenant" as const) : ("tenant" as const),
              subTenantId: u.subTenantId,
              subTenantIds,
              ...staffData,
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
