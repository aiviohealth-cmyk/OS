import { createTenantDb, eq, tenants } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerListTenantsRoute(fastify: any) {
  fastify.get(
    "/api/v1/tenants",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      try {
        const db = await createTenantDb(tenantId);
        const rows = await db
          .select({
            id: tenants.id,
            name: tenants.name,
            slug: tenants.slug,
            bundesland: tenants.bundesland,
            ikNummer: tenants.ikNummer,
          })
          .from(tenants)
          .where(eq(tenants.id, tenantId))
          .limit(1);

        return reply.code(200).send(rows);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch tenants";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
