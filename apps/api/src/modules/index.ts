import { registerStammdatenModule } from "./stammdaten/index.js";
import { registerCareTransitionsModule } from "./care_transitions/index.js";

export async function registerModules(fastify: any) {
  await registerStammdatenModule(fastify);
  await registerCareTransitionsModule(fastify);
}
