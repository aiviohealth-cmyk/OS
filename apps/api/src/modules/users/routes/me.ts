import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  and,
  createTenantDb,
  eq,
  qualifikationskatalog,
  staff as staffTable,
  tenants,
} from "@orai/db";
import { UserSettingsService } from "../services/user-settings.js";
import { resolveRoleShortcode, resolveRoleLabel } from "../../../lib/role-shortcode.js";
import { normalizeBundeslandCode } from "../../../lib/bundesland.js";

const ChangePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const UpdateSettingsSchema = z
  .object({
    language: z.string().min(2).max(10).optional(),
    notifications: z
      .object({
        email: z.boolean().optional(),
        push: z.boolean().optional(),
        sms: z.boolean().optional(),
      })
      .optional(),
  })
  .passthrough();

const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(30).optional(),
});

export async function registerUserMeRoutes(fastify: any) {
  // GET /api/v1/users/me — own profile
  fastify.get(
    "/api/v1/users/me",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const service = new UserSettingsService(user.tenantId);
      const profile = await service.getProfile(user.id);

      if (!profile) {
        return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
      }
      return reply.code(200).send({
        data: {
          ...profile,
          roleShortcode: resolveRoleShortcode(profile.role),
          roleLabel: resolveRoleLabel(profile.role),
        },
      });
    }
  );

  // PATCH /api/v1/users/me/password — change own password
  fastify.patch(
    "/api/v1/users/me/password",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const { oldPassword, newPassword } = ChangePasswordSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        await service.changePassword(user.id, oldPassword, newPassword);
        return reply.code(204).send();
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const msg = error instanceof Error ? error.message : "Failed";
        const statusCode = msg === "Current password is incorrect" ? 403 : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "PASSWORD_CHANGE_ERROR", message: msg } });
      }
    }
  );

  // PATCH /api/v1/users/me/settings — merge JSONB settings
  fastify.patch(
    "/api/v1/users/me/settings",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const patch = UpdateSettingsSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        const updated = await service.updateSettings(user.id, patch);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "SETTINGS_ERROR",
            message: error instanceof Error ? error.message : "Failed",
          },
        });
      }
    }
  );

  // PATCH /api/v1/users/me — update own profile
  fastify.patch(
    "/api/v1/users/me",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const updates = UpdateProfileSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        const updated = await service.updateProfile(user.id, updates);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const msg = error instanceof Error ? error.message : "Failed";
        const statusCode = msg === "User not found" ? 404 : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "PROFILE_UPDATE_ERROR", message: msg } });
      }
    }
  );

  // GET /api/v1/users/me/staff — own staff record
  fastify.get(
    "/api/v1/users/me/staff",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const db = await createTenantDb(user.tenantId);

      const [staffRecord] = await db
        .select()
        .from(staffTable)
        .where(
          and(
            eq(staffTable.userId as any, user.id),
            eq((staffTable as any).tenantId, user.tenantId)
          )
        )
        .limit(1);

      if (!staffRecord) {
        return reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Staff record not found for this user" },
        });
      }

      const maskPayroll = (value: unknown): string | null => {
        if (value === null || value === undefined) return null;
        const str = String(value);
        if (str.length <= 4) return "****";
        return `${str.slice(0, 2)}****${str.slice(-2)}`;
      };

      const isAdmin = user.role === "admin";

      // Resolve primaryQualificationShortcode from qualifikationskatalog
      let primaryQualificationShortcode: Record<string, unknown> | null = null;
      try {
        const pq = staffRecord.primaryQualification as string | undefined;
        if (pq) {
          const [tenantRow] = await db
            .select({ bundesland: tenants.bundesland })
            .from(tenants)
            .where(eq(tenants.id, user.tenantId))
            .limit(1);
          const bundesland = tenantRow?.bundesland
            ? normalizeBundeslandCode(tenantRow.bundesland)
            : undefined;
          const LEGACY_TO_CODE: Record<string, string | null> = {
            pflegefachkraft: "PFK",
            pflegehilfskraft: "PH",
            pflegeassistent: "PA",
            auszubildende: "AUS",
            honorarkraft: "PK",
            sonstige: null,
          };
          let displayCode: string | null = null;
          if (LEGACY_TO_CODE[pq] !== undefined) {
            displayCode = LEGACY_TO_CODE[pq];
            if (displayCode === "PH" && bundesland) {
              const codes = await db
                .select({ code: qualifikationskatalog.code })
                .from(qualifikationskatalog)
                .where(
                  and(
                    eq(qualifikationskatalog.bundesland, bundesland as any),
                    eq(qualifikationskatalog.code, "PH LG1" as any)
                  )
                );
              displayCode = codes.length > 0 ? "PH LG1" : "PH LG2";
            }
          } else {
            displayCode = pq;
          }
          if (displayCode && bundesland) {
            const [entry] = await db
              .select({
                code: qualifikationskatalog.code,
                langform: qualifikationskatalog.langform,
                pillColorFamily: qualifikationskatalog.pillColorFamily,
                pillTextColor: qualifikationskatalog.pillTextColor,
                pillBgColor: qualifikationskatalog.pillBgColor,
                pillBgTint: qualifikationskatalog.pillBgTint,
              })
              .from(qualifikationskatalog)
              .where(
                and(
                  eq(qualifikationskatalog.bundesland, bundesland as any),
                  eq(qualifikationskatalog.code, displayCode as any)
                )
              )
              .limit(1);
            if (entry) primaryQualificationShortcode = { ...entry };
          }
        }
      } catch {
        // best-effort: fall back to null
      }

      const result: Record<string, unknown> = {
        id: staffRecord.id,
        firstName: staffRecord.firstName,
        lastName: staffRecord.lastName,
        role: user.role,
        roleShortcode: resolveRoleShortcode(user.role),
        roleLabel: resolveRoleLabel(user.role),
        handzeichen: staffRecord.handzeichen ?? null,
        qualifications: staffRecord.qualifications ?? [],
        salutation: staffRecord.salutation ?? null,
        gender: staffRecord.gender ?? null,
        phone: staffRecord.phone ?? null,
        mobilePhone: staffRecord.mobilePhone ?? null,
        street: staffRecord.street ?? null,
        houseNumber: staffRecord.houseNumber ?? null,
        postalCode: staffRecord.postalCode ?? null,
        city: staffRecord.city ?? null,
        emergencyContact: staffRecord.emergencyContact ?? null,
        languages: staffRecord.languages ?? [],
        homeLatitude: staffRecord.homeLatitude ?? null,
        homeLongitude: staffRecord.homeLongitude ?? null,
        dateOfBirth: staffRecord.dateOfBirth ?? null,
        driverLicenseClass: staffRecord.driverLicenseClass,
        employmentType: staffRecord.employmentType,
        weeklyHours: staffRecord.weeklyHours ?? null,
        startDate: staffRecord.startDate ?? null,
        endDate: staffRecord.endDate ?? null,
        status: staffRecord.status,
        primaryQualification: staffRecord.primaryQualification,
        primaryQualificationShortcode,
        availability: staffRecord.availability ?? null,
        taxId: isAdmin ? (staffRecord.taxId ?? null) : maskPayroll(staffRecord.taxId),
        socialSecurityNumber: isAdmin
          ? (staffRecord.socialSecurityNumber ?? null)
          : maskPayroll(staffRecord.socialSecurityNumber),
        taxClass: staffRecord.taxClass ?? null,
        religiousAffiliation: staffRecord.religiousAffiliation ?? null,
        healthInsurance: staffRecord.healthInsurance ?? null,
        iban: isAdmin ? (staffRecord.iban ?? null) : maskPayroll(staffRecord.iban),
        bic: isAdmin ? (staffRecord.bic ?? null) : maskPayroll(staffRecord.bic),
      };

      return reply.code(200).send({ data: result });
    }
  );

  // PATCH /api/v1/users/me/staff — update own staff record
  const PAYROLL_FIELDS = [
    "taxId",
    "socialSecurityNumber",
    "taxClass",
    "iban",
    "bic",
    "grossSalaryCents",
    "hourlyRate",
    "costCenter",
    "religiousAffiliation",
  ] as const;

  const EMPLOYMENT_FIELDS = [
    "employmentType",
    "weeklyHours",
    "startDate",
    "endDate",
    "status",
    "primaryQualification",
    "driverLicenseClass",
    "availability",
    "qualifications",
  ] as const;

  const SelfServiceStaffSchema = z.object({
    salutation: z.enum(["herr", "frau", "divers", "keine_angabe"]).nullable().optional(),
    gender: z.enum(["male", "female", "other"]).nullable().optional(),
    phone: z.string().max(20).nullable().optional(),
    mobilePhone: z.string().max(20).nullable().optional(),
    street: z.string().max(255).nullable().optional(),
    houseNumber: z.string().max(20).nullable().optional(),
    postalCode: z.string().max(10).nullable().optional(),
    city: z.string().max(100).nullable().optional(),
    emergencyContact: z
      .object({
        name: z.string().optional(),
        relationship: z.string().optional(),
        phone: z.string().optional(),
      })
      .nullable()
      .optional(),
    availability: z
      .record(z.string(), z.array(z.object({ start: z.string(), end: z.string() })))
      .nullable()
      .optional(),
    languages: z.array(z.string()).optional(),
    homeLatitude: z.number().nullable().optional(),
    homeLongitude: z.number().nullable().optional(),
  });

  fastify.patch(
    "/api/v1/users/me/staff",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const body = request.body as Record<string, unknown> | undefined;

        if (body) {
          for (const field of PAYROLL_FIELDS) {
            if (field in body && body[field] !== undefined) {
              return reply.code(403).send({
                error: {
                  code: "FORBIDDEN",
                  message: `Payroll field '${field}' is not editable via self-service`,
                },
              });
            }
          }
          for (const field of EMPLOYMENT_FIELDS) {
            if (field in body && body[field] !== undefined) {
              return reply.code(403).send({
                error: {
                  code: "FORBIDDEN",
                  message: `Employment field '${field}' is not editable via self-service`,
                },
              });
            }
          }
        }

        const validated = SelfServiceStaffSchema.parse(request.body);

        if (Object.keys(validated).length === 0) {
          return reply.code(400).send({
            error: { code: "NO_FIELDS", message: "No fields to update" },
          });
        }

        const db = await createTenantDb(user.tenantId);

        const [staffRecord] = await db
          .select({ id: staffTable.id })
          .from(staffTable)
          .where(
            and(
              eq(staffTable.userId as any, user.id),
              eq((staffTable as any).tenantId, user.tenantId)
            )
          )
          .limit(1);

        if (!staffRecord) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Staff record not found for this user" },
          });
        }

        const updateData: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(validated)) {
          if (value !== undefined) {
            updateData[key] = value;
          }
        }

        const [updated] = await db
          .update(staffTable)
          .set(updateData as any)
          .where(
            and(
              eq(staffTable.userId as any, user.id),
              eq((staffTable as any).tenantId, user.tenantId)
            )
          )
          .returning();

        if (!updated) {
          return reply.code(500).send({
            error: { code: "INTERNAL_ERROR", message: "Failed to update staff record" },
          });
        }

        const result: Record<string, unknown> = {
          id: updated.id,
          salutation: updated.salutation ?? null,
          gender: updated.gender ?? null,
          phone: updated.phone ?? null,
          mobilePhone: updated.mobilePhone ?? null,
          street: updated.street ?? null,
          houseNumber: updated.houseNumber ?? null,
          postalCode: updated.postalCode ?? null,
          city: updated.city ?? null,
          emergencyContact: updated.emergencyContact ?? null,
          languages: updated.languages ?? [],
          homeLatitude: updated.homeLatitude ?? null,
          homeLongitude: updated.homeLongitude ?? null,
        };

        return reply.code(200).send({ data: result });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "STAFF_UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update staff record",
          },
        });
      }
    }
  );
}
