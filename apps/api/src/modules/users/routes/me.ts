import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { and, createTenantDb, eq, staff as staffTable } from "@orai/db";
import { UserSettingsService } from "../services/user-settings.js";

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
      return reply.code(200).send({ data: profile });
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

      const PAYROLL_FIELDS = [
        "taxId", "socialSecurityNumber", "taxClass",
        "religiousAffiliation", "healthInsurance", "iban", "bic",
        "grossSalaryCents", "hourlyRate", "costCenter",
      ];

      const result: Record<string, unknown> = {
        id: staffRecord.id,
        firstName: staffRecord.firstName,
        lastName: staffRecord.lastName,
        dateOfBirth: staffRecord.dateOfBirth ?? null,
        gender: staffRecord.gender ?? null,
        phone: staffRecord.phone ?? null,
        email: staffRecord.email ?? null,
        street: staffRecord.street ?? null,
        houseNumber: staffRecord.houseNumber ?? null,
        postalCode: staffRecord.postalCode ?? null,
        city: staffRecord.city ?? null,
        qualifications: staffRecord.qualifications ?? [],
        employmentType: staffRecord.employmentType,
        weeklyHours: staffRecord.weeklyHours ?? null,
        startDate: staffRecord.startDate ?? null,
        endDate: staffRecord.endDate ?? null,
        availability: staffRecord.availability ?? null,
        status: staffRecord.status,
        primaryQualification: staffRecord.primaryQualification,
        driverLicenseClass: staffRecord.driverLicenseClass,
        homeLatitude: staffRecord.homeLatitude ?? null,
        homeLongitude: staffRecord.homeLongitude ?? null,
        languages: staffRecord.languages ?? [],
        salutation: staffRecord.salutation ?? null,
        mobilePhone: staffRecord.mobilePhone ?? null,
        emergencyContact: staffRecord.emergencyContact ?? null,
      };

      if (user.role === "admin") {
        for (const field of PAYROLL_FIELDS) {
          result[field] = (staffRecord as any)[field] ?? null;
        }
      }

      return reply.code(200).send({ data: result });
    }
  );

  // PATCH /api/v1/users/me/staff — update own staff record
  const SelfServiceStaffSchema = z.object({
    phone: z.string().max(20).nullable().optional(),
    mobilePhone: z.string().max(20).nullable().optional(),
    email: z.string().email().max(255).nullable().optional(),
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
      .record(
        z.string(),
        z.array(z.object({ start: z.string(), end: z.string() }))
      )
      .nullable()
      .optional(),
    languages: z.array(z.string()).optional(),
  });

  fastify.patch(
    "/api/v1/users/me/staff",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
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
          phone: updated.phone ?? null,
          mobilePhone: updated.mobilePhone ?? null,
          email: updated.email ?? null,
          street: updated.street ?? null,
          houseNumber: updated.houseNumber ?? null,
          postalCode: updated.postalCode ?? null,
          city: updated.city ?? null,
          emergencyContact: updated.emergencyContact ?? null,
          availability: updated.availability ?? null,
          languages: updated.languages ?? [],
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
