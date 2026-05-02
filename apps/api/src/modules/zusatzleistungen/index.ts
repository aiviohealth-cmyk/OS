import type { FastifyInstance } from "fastify";
import { registerZusatzleistungenRoutes } from "./routes/index.js";

export async function registerZusatzleistungenModule(fastify: FastifyInstance) {
  await registerZusatzleistungenRoutes(fastify);
}

export { ZusatzleistungsDetectionService } from "./services/detection.service.js";
export { AbrechnungPrecheckService } from "./services/precheck.service.js";
export * from "./schemas/index.js";
