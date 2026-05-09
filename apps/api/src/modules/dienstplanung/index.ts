import type { FastifyInstance } from "fastify";
import { shiftsRoutes } from "./routes/shifts.js";
import { templatesRoutes } from "./routes/templates.js";
import { availabilityRoutes } from "./routes/availability.js";
import { constraintsRoutes } from "./routes/constraints.js";
<<<<<<< HEAD
import { sollIstRoutes } from "./routes/soll-ist.js";

export async function registerDienstplanungModule(fastify: FastifyInstance) {
  fastify.log.info("Registering Dienstplanung Module");
=======
import { selfServiceRoutes } from "./routes/self-service.js";
import { employeeDocumentsRoutes } from "./routes/employee-documents.js";

export async function registerDienstplanungModule(fastify: FastifyInstance) {
  console.log("📅 Registering Dienstplanung Module...");
>>>>>>> develop

  await fastify.register(async (instance) => {
    await shiftsRoutes(instance);
    await templatesRoutes(instance);
    await availabilityRoutes(instance);
    await constraintsRoutes(instance);
<<<<<<< HEAD
    await sollIstRoutes(instance);
  });

  fastify.log.info("Dienstplanung Module registered");
=======
    await selfServiceRoutes(instance);
    await employeeDocumentsRoutes(instance);
  });

  console.log("✅ Dienstplanung Module registered");
>>>>>>> develop
}

export { ShiftsService } from "./services/shifts.js";
export { TemplatesService } from "./services/templates.js";
export { AvailabilityService } from "./services/availability.js";
export { ConstraintsService } from "./services/constraints.js";
export { ScheduleGeneratorService } from "./services/schedule-generator.js";
<<<<<<< HEAD
export { TourShiftSyncService } from "./services/tour-shift-sync.js";
=======
export { SelfServiceService } from "./services/self-service.js";
export { EmployeeDocumentService } from "./services/employee-documents.js";
>>>>>>> develop
export { detectConflicts } from "./services/conflict-detector.js";
export type {
  ShiftSlot,
  AvailabilityRecord,
  ConflictType,
  Conflict,
} from "./services/conflict-detector.js";
<<<<<<< HEAD
export type { ArbZGWarning } from "./services/schedule-generator.js";
=======
>>>>>>> develop
