import { registerPatientRoutes } from "./routes/patients.js";
import { registerTenantSettingsRoutes } from "./routes/tenant-settings.js";
import { registerStaffRoutes } from "./routes/staff.js";
import { registerContractRoutes } from "./routes/contracts.js";
import { registerKostentraegerRoutes } from "./routes/kostentraeger.js";
import { registerLeistungskomplexeRoutes } from "./routes/leistungskomplexe.js";
import { registerConsentGateRoutes } from "./routes/consent-gates.js";
import { staffDocumentsRoutes } from "./routes/documents.js";
import { registerEmployeeDocumentsRoutes } from "./routes/employee-documents.js";
import { registerStaffQualificationsRoutes } from "./routes/staff-qualifications.js";

export async function registerStammdatenModule(fastify: any) {
  // Register all stammdaten routes
  await registerTenantSettingsRoutes(fastify);
  await registerPatientRoutes(fastify);
  await registerStaffRoutes(fastify);
  await registerContractRoutes(fastify);
  await registerKostentraegerRoutes(fastify);
  await registerLeistungskomplexeRoutes(fastify);
  await registerConsentGateRoutes(fastify);
  await staffDocumentsRoutes(fastify);
  await registerEmployeeDocumentsRoutes(fastify);
  await registerStaffQualificationsRoutes(fastify);
}

export {
  PatientsService,
  StaffService,
  ContractsService,
  KostentraegerService,
  LeistungskomplexeService,
  AnnexService,
} from "./services/index.js";
