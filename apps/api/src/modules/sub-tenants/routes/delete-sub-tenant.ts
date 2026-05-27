import { and, createTenantDb, eq, subTenants } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerDeleteSubTenantRoute(fastify: any) {
  fastify.delete(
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
            message: "Nur GF kann Teilmandanten löschen",
          },
        });
      }

      try {
        const { id } = request.params as { id: string };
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

        await db
          .delete(subTenants)
          .where(and(eq(subTenants.id, id), eq(subTenants.tenantId, tenantId)));

        return reply.code(204).send();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete sub-tenant";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
