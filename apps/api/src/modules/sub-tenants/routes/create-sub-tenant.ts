import { createTenantDb, eq, subTenants } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const CreateSubTenantSchema = z.object({
  name: z.string().min(1).max(255),
  status: z.enum(["draft", "active", "inactive"]).optional().default("active"),
  rechtsform: z.string().max(100).optional().nullable(),
  ikNummer: z.string().max(20).optional().nullable(),
  address: z
    .object({
      strasse: z.string().optional(),
      plz: z.string().optional(),
      ort: z.string().optional(),
    })
    .optional()
    .nullable(),
  phoneNumber: z.string().max(20).optional().nullable(),
  email: z.string().email().max(255).optional().nullable(),
  contactPerson: z.string().max(255).optional().nullable(),
});

export async function registerCreateSubTenantRoute(fastify: any) {
  fastify.post(
    "/api/v1/sub-tenants",
    {
      onRequest: [fastify.authenticate],
      schema: { body: { type: "object" } },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      if (user.role !== "admin") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Nur GF kann Teilmandanten anlegen",
          },
        });
      }

      try {
        const body = request.body as any;
        const validation = CreateSubTenantSchema.safeParse(body);

        if (!validation.success) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: validation.error.message,
            },
          });
        }

        const { name, status, rechtsform, ikNummer, address, phoneNumber, email, contactPerson } =
          validation.data;
        const db = await createTenantDb(tenantId);

        const [newSubTenant] = await db
          .insert(subTenants)
          .values({
            tenantId,
            name,
            isDraft: status === "draft",
            isActive: status === "active",
            rechtsform: rechtsform ?? null,
            ikNummer: ikNummer ?? null,
            address: address ?? null,
            phoneNumber: phoneNumber ?? null,
            email: email ?? null,
            contactPerson: contactPerson ?? null,
          })
          .returning();

        return reply.code(201).send({ data: newSubTenant });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create sub-tenant";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
