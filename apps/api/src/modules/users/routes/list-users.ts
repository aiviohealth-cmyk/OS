import {
  and,
  createTenantDb,
  employeeSubTenants,
  eq,
  inArray,
  qualifications,
  staff as staffTable,
  tenants,
  users,
} from "@orai/db";
import { sql } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

const PRIMARY_QUAL_TO_CATALOG_NAME: Record<string, string> = {
  pflegefachkraft: "Examinierte Pflegefachkraft",
  pflegehilfskraft: "Pflegehilfskraft",
  auszubildende: "Auszubildende Pflege",
};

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

function normalizeBundeslandCode(raw: string): string {
  const MAP: Record<string, string> = {
    NRW: "NW",
    HES: "HE",
    BAY: "BY",
    SAC: "SN",
    ANH: "ST",
    BAD: "BW",
    NDS: "NI",
    THU: "TH",
    BRG: "BB",
    MEP: "MV",
    RPF: "RP",
    SAAR: "SL",
    SH: "SH",
    HH: "HH",
    HB: "HB",
    BE: "BE",
  };
  return MAP[raw.toUpperCase()] || raw;
}

function resolvePrimaryQualShortcode(
  primaryQual: string | undefined | null,
  qualShortcodeMap: Map<string, string | null>
): string | null {
  if (!primaryQual) return null;
  const catalogName = PRIMARY_QUAL_TO_CATALOG_NAME[primaryQual];
  if (!catalogName) return null;
  return qualShortcodeMap.get(catalogName) ?? null;
}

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

        const [tenant] = await db
          .select({ bundesland: tenants.bundesland })
          .from(tenants)
          .where(eq(tenants.id, tenantId))
          .limit(1);
        const bundeslandCode = tenant?.bundesland
          ? normalizeBundeslandCode(tenant.bundesland)
          : null;
        const qualShortcodeMap = new Map<string, string | null>();
        if (bundeslandCode) {
          const qualRows = await db
            .select({ name: qualifications.name, shortcode: qualifications.shortcode })
            .from(qualifications)
            .where(
              and(
                eq(qualifications.bundesland, bundeslandCode as any),
                sql`${qualifications.shortcode} IS NOT NULL`
              )
            );
          for (const row of qualRows) {
            qualShortcodeMap.set(row.name, row.shortcode);
          }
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

        const result = allUsers.map((u) => {
          const responseUser: Record<string, unknown> = {
            id: u.id,
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email ?? "",
            role: u.role,
            roles: u.roles,
            scopeLevel: subTenantId ? ("subTenant" as const) : ("tenant" as const),
            subTenantId: u.subTenantId,
            subTenantIds: subTenantMap[u.id] ?? [],
            ...(staffMap[u.id] ?? {}),
            primaryQualificationShortcode: resolvePrimaryQualShortcode(
              (staffMap[u.id] as any)?.primaryQualification,
              qualShortcodeMap
            ),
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
