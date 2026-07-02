import type { FastifyInstance } from "fastify";
import { autoAssignRoutes } from "./routes/auto-assign.js";
import { registerCareContinuityRoutes } from "./routes/care-continuity.js";
import { copyFromDateRoutes } from "./routes/copy-from-date.js";
import logbookRoutes from "./routes/logbook.js";
import { sseRoutes } from "./routes/sse.js";
import { toursRoutes } from "./routes/tours.js";
import { tripsRoutes } from "./routes/trips.js";
import vehiclesRoutes from "./routes/vehicles.js";
import { tourVersionsRoutes } from "./routes/versions.js";
import { visitsRoutes } from "./routes/visits.js";

export async function registerToursModule(fastify: FastifyInstance) {
  console.log("🗺️  Registering Tours Module...");

  await fastify.register(async (instance) => {
    console.log("🗺️  Registering Tours Module...");

    await sseRoutes(instance);
    // Auto-assign route registered before /:id route to avoid route conflicts
    await autoAssignRoutes(instance);
    await copyFromDateRoutes(instance);
    await toursRoutes(instance);
    await tourVersionsRoutes(instance);
    await visitsRoutes(instance);
    await vehiclesRoutes(instance);
    await tripsRoutes(instance);
    await logbookRoutes(instance);
    await registerCareContinuityRoutes(instance);
  });

  console.log("✅ Tours Module registered");
}

export { toursService } from "./services/tours.js";
export { checkEventsService } from "./services/check-events.js";
export { broadcast } from "./services/sse-broker.js";
export { tourVersionsService } from "./services/tour-versions.js";
export { autoAssignService } from "./services/auto-assign.js";
