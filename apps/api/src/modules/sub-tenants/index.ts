import { registerListSubTenantsRoute } from "./routes/list-sub-tenants.js";
import { registerListTenantsRoute } from "./routes/list-tenants.js";

export async function registerSubTenantsModule(fastify: any) {
  await registerListTenantsRoute(fastify);
  await registerListSubTenantsRoute(fastify);
}
