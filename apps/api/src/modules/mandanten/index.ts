import { registerSoftDeleteTenantRoute } from "./routes/soft-delete-tenant.js";
import { registerDeleteTargetsRoute } from "./routes/delete-targets.js";
import { registerHardDeleteSubTenantRoute } from "./routes/hard-delete-sub-tenant.js";

export async function registerMandantenModule(fastify: any) {
  await registerSoftDeleteTenantRoute(fastify);
  await registerDeleteTargetsRoute(fastify);
  await registerHardDeleteSubTenantRoute(fastify);
}
