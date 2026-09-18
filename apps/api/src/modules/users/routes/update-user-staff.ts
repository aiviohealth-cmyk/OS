import {
  and,
  createTenantDb,
  eq,
  resolveToCatalogCode,
  staff as staffTable,
  users,
} from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const UpdateUserStaffSchema = z.object({
  handzeichen: z.string().max(3).nullable().optional(),
  qualifications: z.array(z.string()).optional(),
  // Primary qualification (SGB XI LK-Abrechnung) — catalog code or legacy enum value
  primaryQualification: z.string().optional(),
  driverLicenseClass: z.enum(["none", "b", "be", "c1", "c1e"]).optional(),
  homeLatitude: z.number().nullable().optional(),
  homeLongitude: z.number().nullable().optional(),
  languages: z.array(z.string()).optional(),
  // Personal / Stammdaten
  salutation: z.enum(["herr", "frau", "divers", "keine_angabe"]).nullable().optional(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "dateOfBirth must be YYYY-MM-DD")
    .nullable()
    .optional(),
  gender: z.enum(["male", "female", "other"]).nullable().optional(),
  phone: z.string().max(20).nullable().optional(),
  mobilePhone: z.string().max(20).nullable().optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      relationship: z.string().optional(),
      phone: z.string().optional(),
    })
    .nullable()
    .optional(),
  // Address
  street: z.string().max(255).nullable().optional(),
  houseNumber: z.string().max(20).nullable().optional(),
  postalCode: z.string().max(10).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  // Employment
  employmentType: z.enum(["vollzeit", "teilzeit", "minijob", "freelance"]).optional(),
  weeklyHours: z.number().nonnegative().nullable().optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "startDate must be YYYY-MM-DD")
    .nullable()
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "endDate must be YYYY-MM-DD")
    .nullable()
    .optional(),
  status: z.enum(["active", "inactive", "on_leave"]).optional(),
  // Payroll / Lohnbuchhaltung
  taxId: z.string().max(20).nullable().optional(),
  socialSecurityNumber: z.string().max(30).nullable().optional(),
  taxClass: z.enum(["1", "2", "3", "4", "5", "6"]).nullable().optional(),
  religiousAffiliation: z
    .enum(["none", "roman_catholic", "protestant", "jewish", "islamic", "free_church", "other"])
    .nullable()
    .optional(),
  healthInsurance: z.string().max(100).nullable().optional(),
  iban: z.string().max(34).nullable().optional(),
  bic: z.string().max(11).nullable().optional(),
  grossSalaryCents: z.number().int().nonnegative().nullable().optional(),
  hourlyRate: z.number().nonnegative().nullable().optional(),
  costCenter: z.string().max(50).nullable().optional(),
});

export async function registerUpdateUserStaffRoute(fastify: any) {
  fastify.patch(
    "/api/v1/users/:id/staff",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update user staff details (requires admin)",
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
          properties: {
            handzeichen: { type: "string", nullable: true },
            qualifications: { type: "array", items: { type: "string" } },
            primaryQualification: { type: "string" },
            driverLicenseClass: { type: "string" },
            homeLatitude: { type: "number", nullable: true },
            homeLongitude: { type: "number", nullable: true },
            languages: { type: "array", items: { type: "string" } },
            salutation: { type: "string", nullable: true },
            dateOfBirth: { type: "string", nullable: true },
            gender: { type: "string", nullable: true },
            phone: { type: "string", nullable: true },
            mobilePhone: { type: "string", nullable: true },
            emergencyContact: { type: "object", nullable: true },
            street: { type: "string", nullable: true },
            houseNumber: { type: "string", nullable: true },
            postalCode: { type: "string", nullable: true },
            city: { type: "string", nullable: true },
            employmentType: { type: "string" },
            weeklyHours: { type: "number", nullable: true },
            startDate: { type: "string", nullable: true },
            endDate: { type: "string", nullable: true },
            status: { type: "string" },
            taxId: { type: "string", nullable: true },
            socialSecurityNumber: { type: "string", nullable: true },
            taxClass: { type: "string", nullable: true },
            religiousAffiliation: { type: "string", nullable: true },
            healthInsurance: { type: "string", nullable: true },
            iban: { type: "string", nullable: true },
            bic: { type: "string", nullable: true },
            grossSalaryCents: { type: "integer", nullable: true },
            hourlyRate: { type: "number", nullable: true },
            costCenter: { type: "string", nullable: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const isAdmin = user.role === "admin";
      const { id: userId } = request.params as { id: string };

      try {
        const validated = UpdateUserStaffSchema.parse(request.body);

        const PAYROLL_FIELDS = [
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

        if (!isAdmin) {
          const hasPayrollField = PAYROLL_FIELDS.some(
            (f) => validated[f] !== undefined && validated[f] !== null
          );
          if (hasPayrollField) {
            return reply.code(403).send({
              error: {
                code: "FORBIDDEN",
                message: "Payroll fields require admin role",
              },
            });
          }
        }

        const db = await createTenantDb(tenantId);

        const [existingUser] = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
          })
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1);

        if (!existingUser) {
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
        }

        const updateData: Record<string, unknown> = {};
        const nonPayrollFields = [
          "handzeichen",
          "qualifications",
          "primaryQualification",
          "driverLicenseClass",
          "homeLatitude",
          "homeLongitude",
          "languages",
          "salutation",
          "dateOfBirth",
          "gender",
          "phone",
          "mobilePhone",
          "emergencyContact",
          "street",
          "houseNumber",
          "postalCode",
          "city",
          "employmentType",
          "weeklyHours",
          "startDate",
          "endDate",
          "status",
        ] as const;

        for (const field of nonPayrollFields) {
          if (validated[field] !== undefined) {
            if (field === "primaryQualification" && typeof validated[field] === "string") {
              updateData[field] = resolveToCatalogCode(validated[field]) ?? validated[field];
            } else {
              updateData[field] = validated[field];
            }
          }
        }
        if (isAdmin) {
          for (const field of PAYROLL_FIELDS) {
            if (validated[field] !== undefined) {
              updateData[field] = validated[field];
            }
          }
        }

        if (Object.keys(updateData).length === 0) {
          return reply.code(400).send({
            error: { code: "NO_FIELDS", message: "No fields to update" },
          });
        }

        const [existingStaff] = await db
          .select({ id: staffTable.id })
          .from(staffTable)
          .where(and(eq(staffTable.userId, userId), eq(staffTable.tenantId, tenantId)))
          .limit(1);

        let updatedStaff: typeof staffTable.$inferSelect | undefined;

        if (existingStaff) {
          [updatedStaff] = await db
            .update(staffTable)
            .set(updateData as Partial<typeof staffTable.$inferInsert>)
            .where(and(eq(staffTable.userId, userId), eq(staffTable.tenantId, tenantId)))
            .returning();
        } else {
          [updatedStaff] = await db
            .insert(staffTable)
            .values({
              userId,
              tenantId,
              firstName: existingUser.firstName,
              lastName: existingUser.lastName,
              ...(updateData as Partial<typeof staffTable.$inferInsert>),
            })
            .returning();
        }

        if (!updatedStaff) {
          return reply.code(404).send({
            error: {
              code: "STAFF_NOT_FOUND",
              message: "Staff record not found for this user",
            },
          });
        }

        return reply.code(200).send({
          data: {
            id: updatedStaff.id,
            handzeichen: updatedStaff.handzeichen ?? null,
            qualifications: updatedStaff.qualifications ?? [],
            primaryQualification: updatedStaff.primaryQualification ?? null,
            driverLicenseClass: updatedStaff.driverLicenseClass ?? null,
            homeLatitude: updatedStaff.homeLatitude ?? null,
            homeLongitude: updatedStaff.homeLongitude ?? null,
            languages: updatedStaff.languages ?? [],
            salutation: updatedStaff.salutation ?? null,
            dateOfBirth: updatedStaff.dateOfBirth ?? null,
            gender: updatedStaff.gender ?? null,
            phone: updatedStaff.phone ?? null,
            mobilePhone: updatedStaff.mobilePhone ?? null,
            emergencyContact: updatedStaff.emergencyContact ?? null,
            street: updatedStaff.street ?? null,
            houseNumber: updatedStaff.houseNumber ?? null,
            postalCode: updatedStaff.postalCode ?? null,
            city: updatedStaff.city ?? null,
            employmentType: updatedStaff.employmentType ?? null,
            weeklyHours: updatedStaff.weeklyHours ?? null,
            startDate: updatedStaff.startDate ?? null,
            endDate: updatedStaff.endDate ?? null,
            status: updatedStaff.status ?? null,
            taxId: updatedStaff.taxId ?? null,
            socialSecurityNumber: updatedStaff.socialSecurityNumber ?? null,
            taxClass: updatedStaff.taxClass ?? null,
            religiousAffiliation: updatedStaff.religiousAffiliation ?? null,
            healthInsurance: updatedStaff.healthInsurance ?? null,
            iban: updatedStaff.iban ?? null,
            bic: updatedStaff.bic ?? null,
            grossSalaryCents: updatedStaff.grossSalaryCents ?? null,
            hourlyRate: updatedStaff.hourlyRate ?? null,
            costCenter: updatedStaff.costCenter ?? null,
          },
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const message =
          error instanceof Error ? error.message : "Failed to update user staff details";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
