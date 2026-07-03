import { and, createTenantDb, employeeSubTenants, eq, staff as staffTable, users } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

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
              const staffRows = await db
                .select({
                  primaryQualification: staffTable.primaryQualification,
                  driverLicenseClass: staffTable.driverLicenseClass,
                  homeLatitude: staffTable.homeLatitude,
                  homeLongitude: staffTable.homeLongitude,
                  languages: staffTable.languages,
                  salutation: staffTable.salutation,
                  dateOfBirth: staffTable.dateOfBirth,
                  gender: staffTable.gender,
                  phone: staffTable.phone,
                  mobilePhone: staffTable.mobilePhone,
                  emergencyContact: staffTable.emergencyContact,
                  street: staffTable.street,
                  houseNumber: staffTable.houseNumber,
                  postalCode: staffTable.postalCode,
                  city: staffTable.city,
                  employmentType: staffTable.employmentType,
                  weeklyHours: staffTable.weeklyHours,
                  startDate: staffTable.startDate,
                  endDate: staffTable.endDate,
                  status: staffTable.status,
                  taxId: staffTable.taxId,
                  socialSecurityNumber: staffTable.socialSecurityNumber,
                  taxClass: staffTable.taxClass,
                  religiousAffiliation: staffTable.religiousAffiliation,
                  healthInsurance: staffTable.healthInsurance,
                  iban: staffTable.iban,
                  bic: staffTable.bic,
                  grossSalaryCents: staffTable.grossSalaryCents,
                  hourlyRate: staffTable.hourlyRate,
                  costCenter: staffTable.costCenter,
                })
                .from(staffTable)
                .where(eq(staffTable.userId, u.id));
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
