import type { FastifyInstance } from "fastify";
import { tenantGroupsRoutes } from "./routes/tenant-groups.js";

export async function registerTenantGroupsModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await tenantGroupsRoutes(instance);
  });
}

export { tenantGroupsService } from "./services/tenant-groups.js";
