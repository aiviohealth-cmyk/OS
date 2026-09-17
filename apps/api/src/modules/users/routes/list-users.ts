import {
  and,
  createTenantDb,
  employeeSubTenants,
  eq,
  inArray,
  staff as staffTable,
  qualifikationskatalog,
  tenants,
  users,
} from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { resolveRoleShortcode, resolveRoleLabel } from "../../../lib/role-shortcode.js";
import { normalizeBundeslandCode } from "../../../lib/bundesland.js";

const STAFF_FIELDS = {
  handzeichen: (staffTable as any).handzeichen,
  qualifications: (staffTable as any).qualifications,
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
};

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

export async function registerListUsersRoute(fastify: any) {
  fastify.get(
    "/api/v1/users",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const isAdmin = user.role === "admin";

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

        const subTenantMap: Record<string, string[]> = {};
        const staffMap: Record<string, Record<string, unknown>> = {};

        if (allUsers.length > 0) {
          const userIds = allUsers.map((u) => u.id);

          try {
            const subTenantRows = await db
              .select({
                employeeId: employeeSubTenants.employeeId,
                subTenantId: employeeSubTenants.subTenantId,
              })
              .from(employeeSubTenants)
              .where(inArray(employeeSubTenants.employeeId, userIds));
            for (const row of subTenantRows) {
              if (!subTenantMap[row.employeeId]) {
                subTenantMap[row.employeeId] = [];
              }
              subTenantMap[row.employeeId].push(row.subTenantId);
            }
          } catch {
            // employee_sub_tenants may not be populated for all tenants
          }

          try {
            const staffRows: any[] = await db
              .select({ ...STAFF_FIELDS, userId: (staffTable as any).userId })
              .from(staffTable as any)
              .where(inArray((staffTable as any).userId, userIds));
            for (const row of staffRows) {
              const { userId: staffUserId, ...data } = row;
              staffMap[staffUserId] = data;
            }
          } catch {
            // staff table may not be populated for all users
          }
        }

        // Resolve tenant bundesland for qualifikationskatalog lookup
        let tenantBundesland: string | undefined;
        try {
          const [tenantRow] = await db
            .select({ bundesland: tenants.bundesland })
            .from(tenants)
            .where(eq(tenants.id, tenantId))
            .limit(1);
          if (tenantRow?.bundesland) {
            tenantBundesland = normalizeBundeslandCode(tenantRow.bundesland);
          }
        } catch {
          // tenant bundesland resolution is best-effort
        }

        // Load qualifikationskatalog entries for tenant's bundesland
        const katalogEntries: {
          code: string;
          langform: string;
          pillColorFamily: string | null;
          pillTextColor: string | null;
          pillBgColor: string | null;
          pillBgTint: string | null;
        }[] = [];
        if (tenantBundesland) {
          try {
            katalogEntries.push(
              ...(await db
                .select({
                  code: qualifikationskatalog.code,
                  langform: qualifikationskatalog.langform,
                  pillColorFamily: qualifikationskatalog.pillColorFamily,
                  pillTextColor: qualifikationskatalog.pillTextColor,
                  pillBgColor: qualifikationskatalog.pillBgColor,
                  pillBgTint: qualifikationskatalog.pillBgTint,
                })
                .from(qualifikationskatalog)
                .where(eq(qualifikationskatalog.bundesland, tenantBundesland as any)))
            );
          } catch {
            // katalog may not exist yet
          }
        }
        const katalogByCode = new Map(katalogEntries.map((e) => [e.code, e]));

        const LEGACY_TO_CODE: Record<string, string | null> = {
          pflegefachkraft: "PFK",
          pflegehilfskraft: "PH",
          pflegeassistent: "PA",
          auszubildende: "AUS",
          honorarkraft: "PK",
          sonstige: null,
        };

        const result = allUsers.map((u) => {
          const staffData = staffMap[u.id] ?? {};
          const pq = (staffData?.primaryQualification as string | undefined) ?? "";
          // Resolve the display code: legacy enum or already a catalog code
          let displayCode: string | null = null;
          if (LEGACY_TO_CODE[pq] !== undefined) {
            displayCode = LEGACY_TO_CODE[pq];
            if (displayCode === "PH") {
              // PH LG1 preferred, fallback to PH LG2
              displayCode = katalogByCode.has("PH LG1")
                ? "PH LG1"
                : katalogByCode.has("PH LG2")
                  ? "PH LG2"
                  : null;
            }
          } else if (pq) {
            // Already a catalog code or text
            displayCode = pq;
          }

          let primaryQualificationShortcode: Record<string, unknown> | null = null;
          if (displayCode) {
            const entry = katalogByCode.get(displayCode);
            if (entry) primaryQualificationShortcode = { ...entry };
          }

          const responseUser: Record<string, unknown> = {
            id: u.id,
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email ?? "",
            role: u.role,
            roleShortcode: resolveRoleShortcode(u.role),
            roleLabel: resolveRoleLabel(u.role),
            roles: u.roles,
            scopeLevel: subTenantId ? ("subTenant" as const) : ("tenant" as const),
            subTenantId: u.subTenantId,
            subTenantIds: subTenantMap[u.id] ?? [],
            ...staffData,
            primaryQualificationShortcode,
          };
          if (!isAdmin) {
            for (const key of PAYROLL_KEYS) {
              delete responseUser[key];
            }
          }
          return responseUser;
        });

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch users";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
