import { registerCreateSubTenantRoute } from "./routes/create-sub-tenant.js";
import { registerDeleteSubTenantRoute } from "./routes/delete-sub-tenant.js";
import { registerListSubTenantsRoute } from "./routes/list-sub-tenants.js";
import { registerListTenantsRoute } from "./routes/list-tenants.js";
import { registerUpdateSubTenantRoute } from "./routes/update-sub-tenant.js";

export async function registerSubTenantsModule(fastify: any) {
  await registerListTenantsRoute(fastify);
  await registerListSubTenantsRoute(fastify);
  await registerCreateSubTenantRoute(fastify);
  await registerUpdateSubTenantRoute(fastify);
  await registerDeleteSubTenantRoute(fastify);
}
