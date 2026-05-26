import type { FastifyRequest, FastifyReply } from "fastify";
import { createTenantDb, subTenants, eq } from "@aivio/db";
import { z } from "zod";

const CreateSubTenantSchema = z.object({
  name: z.string().min(1).max(255),
  status: z.enum(["draft", "active", "inactive"]).optional().default("draft"),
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

        const { name, status = "draft" } = validation.data;
        const db = await createTenantDb(tenantId);

        const [newSubTenant] = await db
          .insert(subTenants)
          .values({
            tenantId,
            name,
            isDraft: status === "draft",
            isActive: status === "active",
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
