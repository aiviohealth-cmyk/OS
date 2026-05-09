import type { FastifyInstance } from "fastify";
import { registerTiStatusRoutes } from "./routes/status.js";
import { registerSmcbRoutes } from "./routes/smcb.js";
import { registerKimRoutes } from "./routes/kim.js";
import { registerVzdRoutes } from "./routes/vzd.js";
import { registerEvoRoutes } from "./routes/evo.js";

export async function registerTiModule(fastify: FastifyInstance) {
  await registerTiStatusRoutes(fastify);
  await registerSmcbRoutes(fastify);
  await registerKimRoutes(fastify);
  await registerVzdRoutes(fastify);
  await registerEvoRoutes(fastify);
}

export { TiEinrichtungService } from "./services/ti-einrichtung.service.js";
export { KimService } from "./services/kim.service.js";
export { VzdService } from "./services/vzd.service.js";
export { EvoService } from "./services/evo.js";
export {
  StubTiGatewayAdapter,
  TiGatewayNotConfiguredError,
} from "./gateway/stub.adapter.js";
export type { TiGatewayAdapter } from "./gateway/ti-gateway.interface.js";
export * from "./schemas/index.js";
