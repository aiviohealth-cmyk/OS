import type { FastifyInstance } from "fastify";
import { toursRoutes } from "./routes/tours.js";
import { visitsRoutes } from "./routes/visits.js";
import { sseRoutes } from "./routes/sse.js";

export async function registerToursModule(fastify: FastifyInstance) {
  console.log("🗺️  Registering Tours Module...");

  await fastify.register(async (instance) => {
    // SSE must be registered before /:id route to avoid shadowing /live
    await sseRoutes(instance);
    await toursRoutes(instance);
    await visitsRoutes(instance);
  });

  console.log("✅ Tours Module registered");
}

export { toursService } from "./services/tours.js";
export { checkEventsService } from "./services/check-events.js";
export { broadcast } from "./services/sse-broker.js";
