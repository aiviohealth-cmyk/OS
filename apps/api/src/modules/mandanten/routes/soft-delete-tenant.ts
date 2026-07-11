import { createTenantDb, eq, tenants } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerSoftDeleteTenantRoute(fastify: any) {
  fastify.delete(
    "/api/v1/mandanten/:id",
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
            message: "Nur GF kann Mandanten deaktivieren",
          },
        });
      }

      try {
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply.code(403).send({
            error: {
              code: "FORBIDDEN",
              message: "Sie können nur Ihren eigenen Mandanten deaktivieren",
            },
          });
        }

        const db = await createTenantDb(tenantId);

        const existing = await db
          .select({ id: tenants.id, active: tenants.active })
          .from(tenants)
          .where(eq(tenants.id, tenantId));

        if (existing.length === 0) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Mandant nicht gefunden" },
          });
        }

        if (!existing[0].active) {
          return reply.code(409).send({
            error: { code: "CONFLICT", message: "Mandant ist bereits deaktiviert" },
          });
        }

        const [updated] = await db
          .update(tenants)
          .set({ active: false, updatedAt: new Date() })
          .where(eq(tenants.id, tenantId))
          .returning({ id: tenants.id, active: tenants.active });

        return reply.code(200).send({ data: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to deactivate tenant";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
