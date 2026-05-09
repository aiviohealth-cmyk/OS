<<<<<<< HEAD
import type { FastifyInstance } from "fastify";
import { registerKostentraegerRoutes } from "./kostentraeger.js";
import { registerGkvDirectoryRoutes } from "./gkvDirectory.js";
import { registerAddressRoutes } from "./address.js";

export async function registerStammdatenRoutes(fastify: FastifyInstance) {
  await registerKostentraegerRoutes(fastify);
  await registerGkvDirectoryRoutes(fastify);
  await registerAddressRoutes(fastify);
}
=======
export { registerTenantSettingsRoutes } from "./tenant-settings.js";
export { registerVehicleRoutes } from "./vehicles.js";
>>>>>>> main
