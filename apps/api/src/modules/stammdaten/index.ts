import { registerTenantSettingsRoutes } from "./routes/tenant-settings.js";
import { registerVehicleRoutes } from "./routes/vehicles.js";

export async function registerStammdatenModule(fastify: any) {
  await registerTenantSettingsRoutes(fastify);
  await registerVehicleRoutes(fastify);
}