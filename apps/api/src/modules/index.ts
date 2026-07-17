import { registerStammdatenModule } from "./stammdaten/index.js";
import { registerCareTransitionsModule } from "./care_transitions/index.js";
import { registerAdminModule } from "./admin/index.js";
import { registerGkvModuleWrapper } from "./gkv/index.js";

export async function registerModules(fastify: any) {
  await registerStammdatenModule(fastify);
  await registerCareTransitionsModule(fastify);
  await registerAdminModule(fastify);
  await registerGkvModuleWrapper(fastify);
}
