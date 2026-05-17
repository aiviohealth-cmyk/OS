import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { createTenantDb, users, eq, and, staff as staffTable } from "@aivio/db";

const UpdateUserStaffSchema = z.object({
  primaryQualification: z
    .enum([
      "pflegefachkraft",
      "pflegehilfskraft",
      "pflegeassistent",
      "auszubildende",
      "honorarkraft",
      "sonstige",
    ])
    .optional(),
  driverLicenseClass: z.enum(["none", "b", "be", "c1", "c1e"]).optional(),
  homeLatitude: z.number().nullable().optional(),
  homeLongitude: z.number().nullable().optional(),
  languages: z.array(z.string()).optional(),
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
            primaryQualification: {
              type: "string",
              enum: [
                "pflegefachkraft",
                "pflegehilfskraft",
                "pflegeassistent",
                "auszubildende",
                "honorarkraft",
                "sonstige",
              ],
            },
            driverLicenseClass: {
              type: "string",
              enum: ["none", "b", "be", "c1", "c1e"],
            },
            homeLatitude: { type: "number", nullable: true },
            homeLongitude: { type: "number", nullable: true },
            languages: { type: "array", items: { type: "string" } },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  primaryQualification: { type: "string" },
                  driverLicenseClass: { type: "string" },
                  homeLatitude: { type: "number", nullable: true },
                  homeLongitude: { type: "number", nullable: true },
                  languages: { type: "array", items: { type: "string" } },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;
      const { id: userId } = request.params as { id: string };

      try {
        const validated = UpdateUserStaffSchema.parse(request.body);
        const db = await createTenantDb(tenantId);

        const [existingUser] = await db
          .select({ id: users.id, firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1);

        if (!existingUser) {
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
        }

        const updateData: any = {};
        if (validated.primaryQualification !== undefined) {
          updateData.primaryQualification = validated.primaryQualification;
        }
        if (validated.driverLicenseClass !== undefined) {
          updateData.driverLicenseClass = validated.driverLicenseClass;
        }
        if (validated.homeLatitude !== undefined) {
          updateData.homeLatitude = validated.homeLatitude;
        }
        if (validated.homeLongitude !== undefined) {
          updateData.homeLongitude = validated.homeLongitude;
        }
        if (validated.languages !== undefined) {
          updateData.languages = validated.languages;
        }

        const [updatedStaff] = await db
          .update(staffTable)
          .set(updateData as any)
          .where(
            and(eq(staffTable.userId as any, userId), eq((staffTable as any).tenantId, tenantId))
          )
          .returning();

        return reply.code(200).send({
          data: {
            id: updatedStaff?.id || userId,
            primaryQualification: (updatedStaff as any)?.primaryQualification || null,
            driverLicenseClass: (updatedStaff as any)?.driverLicenseClass || null,
            homeLatitude: (updatedStaff as any)?.homeLatitude || null,
            homeLongitude: (updatedStaff as any)?.homeLongitude || null,
            languages: (updatedStaff as any)?.languages || [],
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
