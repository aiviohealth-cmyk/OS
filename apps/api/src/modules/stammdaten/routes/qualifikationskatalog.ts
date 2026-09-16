import type { FastifyReply, FastifyRequest } from "fastify";
import { QualifikationskatalogService } from "../services/qualifikationskatalog.js";

export async function registerQualifikationskatalogRoutes(fastify: any) {
  fastify.get(
    "/api/v1/qualifikationskatalog",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { bundesland } = request.query as { bundesland?: string };

      const service = new QualifikationskatalogService(user.tenantId);
      const list = await service.listByBundesland(bundesland);
      return reply.code(200).send({ data: list });
    }
  );
}
