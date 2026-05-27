import { and, createTenantDb, eq, subTenants } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const UpdateSubTenantSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  status: z.enum(["draft", "active", "inactive"]).optional(),
});

export async function registerUpdateSubTenantRoute(fastify: any) {
  fastify.patch(
    "/api/v1/sub-tenants/:id",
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
            message: "Nur GF kann Teilmandanten bearbeiten",
          },
        });
      }

      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;
        const validation = UpdateSubTenantSchema.safeParse(body);

        if (!validation.success) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: validation.error.message,
            },
          });
        }

        const { name, status } = validation.data;
        const db = await createTenantDb(tenantId);

        const existing = await db
          .select({ id: subTenants.id })
          .from(subTenants)
          .where(and(eq(subTenants.id, id), eq(subTenants.tenantId, tenantId)));

        if (existing.length === 0) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Teilmandant nicht gefunden" },
          });
        }

        const updateData: any = {};
        if (name !== undefined) {
          updateData.name = name;
        }
        if (status !== undefined) {
          updateData.isDraft = status === "draft";
          updateData.isActive = status === "active";
        }

        const [updatedSubTenant] = await db
          .update(subTenants)
          .set({ ...updateData, updatedAt: new Date() })
          .where(and(eq(subTenants.id, id), eq(subTenants.tenantId, tenantId)))
          .returning();

        return reply.code(200).send({ data: updatedSubTenant });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update sub-tenant";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
