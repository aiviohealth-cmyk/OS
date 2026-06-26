import { randomBytes, scryptSync } from "node:crypto";
import { createTenantDb, eq, staff as staffTable, userRoleEnum, users } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const CreateUserBodySchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: z.enum(["admin", "coordinator", "caregiver", "billing", "readonly", "pflegehilfe"]),
  scopeLevel: z.enum(["group", "tenant", "sub_tenant"]).optional(),
  subTenantIds: z.array(z.string().uuid()).optional(),
});

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export async function registerCreateUserRoute(fastify: any) {
  fastify.post(
    "/api/v1/users",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new user",
        tags: ["Users"],
        body: {
          type: "object",
          required: ["email", "firstName", "lastName", "role"],
          properties: {
            email: { type: "string", format: "email" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            role: {
              type: "string",
              enum: ["admin", "coordinator", "caregiver", "billing", "readonly", "pflegehilfe"],
            },
            scopeLevel: {
              type: "string",
              enum: ["group", "tenant", "sub_tenant"],
            },
            subTenantIds: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as any;
        const tenantId = user.tenantId;
        const body = request.body as any;

        const validated = CreateUserBodySchema.parse(body);

        const db = await createTenantDb(tenantId);

        const result = await db.transaction(async (tx) => {
          // Check if user already exists
          const existingUser = await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, validated.email))
            .limit(1);

          if (existingUser.length > 0) {
            throw new Error("User with this email already exists");
          }

          // Generate temporary password
          const tempPassword = `TempPass${randomBytes(4).toString("hex")}`;

          // Create user entry
          const [newUser] = await tx
            .insert(users)
            .values({
              tenantId,
              email: validated.email,
              passwordHash: hashPassword(tempPassword),
              firstName: validated.firstName,
              lastName: validated.lastName,
              role: validated.role,
              active: true,
            })
            .returning();

          // Create staff entry with userId reference
          const [newStaff] = await tx
            .insert(staffTable)
            .values({
              tenantId,
              userId: newUser.id,
              firstName: validated.firstName,
              lastName: validated.lastName,
              email: validated.email,
              status: "active",
            })
            .onConflictDoUpdate({
              target: [staffTable.email, staffTable.tenantId],
              set: {
                userId: newUser.id,
                firstName: validated.firstName,
                lastName: validated.lastName,
                updatedAt: new Date(),
              },
            })
            .returning();

          return {
            user: {
              id: newUser.id,
              email: newUser.email,
              firstName: newUser.firstName,
              lastName: newUser.lastName,
              role: newUser.role,
            },
            staff: newStaff,
            temporaryPassword: tempPassword,
          };
        });

        const response = {
          id: result.user.id,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          role: result.user.role,
          scopeLevel: "tenant" as const,
          subTenantIds: [],
          temporaryPassword: result.temporaryPassword,
        };

        return reply.code(201).send({ data: response });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors.map((e: any) => `${e.path.join(".")}: ${e.message}`).join(", "),
            },
          });
        }
        const message = error instanceof Error ? error.message : "Failed to create user";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
