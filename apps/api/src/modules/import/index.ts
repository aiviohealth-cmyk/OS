import { registerPatientImportRoutes } from "./routes/patients.js";
import { registerStaffImportRoutes } from "./routes/staff.js";

export async function registerImportModule(fastify: any) {
  await registerPatientImportRoutes(fastify);
  await registerStaffImportRoutes(fastify);
}

export { ImportService } from "./services/import-service.js";
export { StaffImportService } from "./services/staff-import-service.js";
export {
  autoMapColumns,
  autoMapStaffColumns,
  applyMapping,
  applyStaffMapping,
  validateMappedRow,
  validateMappedStaffRow,
} from "./services/column-mapper.js";
