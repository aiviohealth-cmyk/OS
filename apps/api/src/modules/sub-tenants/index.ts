import { registerListSubTenantsRoute } from "./routes/list-sub-tenants.js";

export async function registerSubTenantsModule(fastify: any) {
  await registerListSubTenantsRoute(fastify);
}
