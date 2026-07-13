import { createTenantDb, eq, subTenants } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerDeleteTargetsRoute(fastify: any) {
  fastify.get(
    "/api/v1/mandanten/:id/teilmandanten/delete-targets",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      if (user.role !== "admin") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Nur GF kann Löschziele abrufen",
          },
        });
      }

      try {
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply.code(403).send({
            error: {
              code: "FORBIDDEN",
              message: "Sie können nur Löschziele für Ihren eigenen Mandanten abrufen",
            },
          });
        }

        const db = await createTenantDb(tenantId);

        const targets = await db
          .select({
            id: subTenants.id,
            name: subTenants.name,
            isActive: subTenants.isActive,
          })
          .from(subTenants)
          .where(eq(subTenants.tenantId, tenantId))
          .orderBy(subTenants.name);

        return reply.code(200).send({ data: targets });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch delete targets";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
