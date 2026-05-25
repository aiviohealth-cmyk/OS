import type { FastifyInstance } from "fastify";
import { shiftsRoutes } from "./routes/shifts.js";
import { templatesRoutes } from "./routes/templates.js";
import { availabilityRoutes } from "./routes/availability.js";
import { constraintsRoutes } from "./routes/constraints.js";
import { selfServiceRoutes } from "./routes/self-service.js";
import { employeeDocumentsRoutes } from "./routes/employee-documents.js";
import { vertretungRoutes } from "./routes/vertretung.js";
import { kpiRoutes } from "./routes/kpi.js";
import { sollIstSummaryRoutes } from "./routes/soll-ist-summary.js";
import { tourSyncRoutes } from "./routes/tour-sync.js";

export async function registerDienstplanungModule(fastify: FastifyInstance) {
  console.log("📅 Registering Dienstplanung Module...");

  await fastify.register(async (instance) => {
    await shiftsRoutes(instance);
    await templatesRoutes(instance);
    await availabilityRoutes(instance);
    await constraintsRoutes(instance);
    await selfServiceRoutes(instance);
    await employeeDocumentsRoutes(instance);
    await vertretungRoutes(instance);
    await kpiRoutes(instance);
    await sollIstSummaryRoutes(instance);
    await tourSyncRoutes(instance);
  });

  console.log("✅ Dienstplanung module registered");
}

export { ShiftsService } from "./services/shifts.js";
export { TemplatesService } from "./services/templates.js";
export { AvailabilityService } from "./services/availability.js";
export { ConstraintsService } from "./services/constraints.js";
export { ScheduleGeneratorService } from "./services/schedule-generator.js";
export { SelfServiceService } from "./services/self-service.js";
export { EmployeeDocumentService } from "./services/employee-documents.js";
export { detectConflicts } from "./services/conflict-detector.js";
export type {
  ShiftSlot,
  AvailabilityRecord,
  ConflictType,
  Conflict,
} from "./services/conflict-detector.js";
