import type { FastifyInstance } from "fastify";
import { shiftsRoutes } from "./routes/shifts.js";
import { templatesRoutes } from "./routes/templates.js";
import { availabilityRoutes } from "./routes/availability.js";
import { constraintsRoutes } from "./routes/constraints.js";
import { sollIstRoutes } from "./routes/soll-ist.js";

export async function registerDienstplanungModule(fastify: FastifyInstance) {
  fastify.log.info("Registering Dienstplanung Module");

  await fastify.register(async (instance) => {
    await shiftsRoutes(instance);
    await templatesRoutes(instance);
    await availabilityRoutes(instance);
    await constraintsRoutes(instance);
    await sollIstRoutes(instance);
  });

  fastify.log.info("Dienstplanung Module registered");
}

export { ShiftsService } from "./services/shifts.js";
export { TemplatesService } from "./services/templates.js";
export { AvailabilityService } from "./services/availability.js";
export { ConstraintsService } from "./services/constraints.js";
export { ScheduleGeneratorService } from "./services/schedule-generator.js";
export { TourShiftSyncService } from "./services/tour-shift-sync.js";
export { detectConflicts } from "./services/conflict-detector.js";
export type {
  ShiftSlot,
  AvailabilityRecord,
  ConflictType,
  Conflict,
} from "./services/conflict-detector.js";
export type { ArbZGWarning } from "./services/schedule-generator.js";
