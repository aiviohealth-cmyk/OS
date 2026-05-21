import type { FastifyRequest, FastifyReply } from "fastify";
import { createTenantDb, users, eq, and, employeeSubTenants, staff as staffTable } from "@aivio/db";

export async function registerListUsersRoute(fastify: any) {
  fastify.get(
    "/api/v1/users",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const isAdmin = user.role === "admin";

      const PAYROLL_KEYS = [
        "taxId",
        "socialSecurityNumber",
        "taxClass",
        "religiousAffiliation",
        "healthInsurance",
        "iban",
        "bic",
        "grossSalaryCents",
        "hourlyRate",
        "costCenter",
      ] as const;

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
            let staffData: Record<string, unknown> = {};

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
                  salutation: (staffTable as any).salutation,
                  dateOfBirth: (staffTable as any).dateOfBirth,
                  gender: (staffTable as any).gender,
                  phone: (staffTable as any).phone,
                  mobilePhone: (staffTable as any).mobilePhone,
                  emergencyContact: (staffTable as any).emergencyContact,
                  street: (staffTable as any).street,
                  houseNumber: (staffTable as any).houseNumber,
                  postalCode: (staffTable as any).postalCode,
                  city: (staffTable as any).city,
                  employmentType: (staffTable as any).employmentType,
                  weeklyHours: (staffTable as any).weeklyHours,
                  startDate: (staffTable as any).startDate,
                  endDate: (staffTable as any).endDate,
                  status: (staffTable as any).status,
                  taxId: (staffTable as any).taxId,
                  socialSecurityNumber: (staffTable as any).socialSecurityNumber,
                  taxClass: (staffTable as any).taxClass,
                  religiousAffiliation: (staffTable as any).religiousAffiliation,
                  healthInsurance: (staffTable as any).healthInsurance,
                  iban: (staffTable as any).iban,
                  bic: (staffTable as any).bic,
                  grossSalaryCents: (staffTable as any).grossSalaryCents,
                  hourlyRate: (staffTable as any).hourlyRate,
                  costCenter: (staffTable as any).costCenter,
                })
                .from(staffTable as any)
                .where(eq((staffTable as any).userId, u.id));
              if (staffRows.length > 0) {
                staffData = staffRows[0];
              }
            } catch {
              // staff table may not be populated for all users
            }

            const responseUser: Record<string, unknown> = {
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
            if (!isAdmin) {
              for (const key of PAYROLL_KEYS) {
                delete responseUser[key];
              }
            }
            return responseUser;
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
