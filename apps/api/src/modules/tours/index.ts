import type { FastifyInstance } from "fastify";
import { toursRoutes } from "./routes/tours.js";
import { visitsRoutes } from "./routes/visits.js";
import { sseRoutes } from "./routes/sse.js";
<<<<<<< HEAD
=======
import { tourVersionsRoutes } from "./routes/versions.js";
import { autoAssignRoutes } from "./routes/auto-assign.js";
>>>>>>> develop

export async function registerToursModule(fastify: FastifyInstance) {
  console.log("🗺️  Registering Tours Module...");

  await fastify.register(async (instance) => {
    // SSE must be registered before /:id route to avoid shadowing /live
    await sseRoutes(instance);
<<<<<<< HEAD
    await toursRoutes(instance);
=======
    // Auto-assign routes registered before /:id to avoid route conflicts
    await autoAssignRoutes(instance);
    await toursRoutes(instance);
    await tourVersionsRoutes(instance);
>>>>>>> develop
    await visitsRoutes(instance);
  });

  console.log("✅ Tours Module registered");
}

export { toursService } from "./services/tours.js";
export { checkEventsService } from "./services/check-events.js";
export { broadcast } from "./services/sse-broker.js";
<<<<<<< HEAD
=======
export { tourVersionsService } from "./services/tour-versions.js";
export { autoAssignService } from "./services/auto-assign.js";
>>>>>>> develop
