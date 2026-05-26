import type { FastifyRequest, FastifyReply } from "fastify";
import { createTenantDb, subTenants, eq, and } from "@aivio/db";

export async function registerListSubTenantsRoute(fastify: any) {
  fastify.get(
    "/api/v1/sub-tenants",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      try {
        const db = await createTenantDb(tenantId);
        const query = request.query as any;
        const status = query?.status ?? "active";
        const includeStats = query?.includeStats === "true";

        let whereClause = eq(subTenants.tenantId, tenantId);
        if (status !== "all") {
          const isActive = status !== "inactive";
          whereClause = and(eq(subTenants.tenantId, tenantId), eq(subTenants.isActive, isActive))!;
        }

        const rows = await db
          .select({
            id: subTenants.id,
            name: subTenants.name,
            isActive: subTenants.isActive,
            isDraft: subTenants.isDraft,
          })
          .from(subTenants)
          .where(whereClause)
          .orderBy(subTenants.createdAt);

        const result = rows.map((st) => ({
          id: st.id,
          name: st.name,
          type: "ambulant" as const,
          description: null as string | null,
          status: st.isDraft ? "draft" : st.isActive ? "active" : "inactive",
          ...(includeStats && {
            stats: { employees: 0, patients: 0, tours: 0, kvClaims: 0 },
          }),
        }));

        return reply.code(200).send({ data: result });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch sub-tenants";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
