import multipart from "@fastify/multipart";
import { registerPatientRoutes } from "./routes/patients.js";
import { registerPatientContactRoutes } from "./routes/patient_contacts.js";
import { registerTenantSettingsRoutes } from "./routes/tenant-settings.js";
import { registerStaffRoutes } from "./routes/staff.js";
import { registerContractRoutes } from "./routes/contracts.js";
import { registerKostentraegerRoutes } from "./routes/kostentraeger.js";
import { registerLeistungskomplexeRoutes } from "./routes/leistungskomplexe.js";
import { registerConsentGateRoutes } from "./routes/consent-gates.js";
import { registerGkvDirectoryRoutes } from "./routes/gkvDirectory.js";
import { registerAddressRoutes } from "./routes/address.js";
import { registerPatientDocumentsRoutes } from "./routes/patient-documents.js";

export async function registerStammdatenModule(fastify: any) {
  // Register multipart for file uploads (logo, documents)
  await fastify.register(multipart, {
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB max for logo
    },
  });

  await registerTenantSettingsRoutes(fastify);
  await registerPatientRoutes(fastify);
  await registerPatientContactRoutes(fastify);
  await registerStaffRoutes(fastify);
  await registerContractRoutes(fastify);
  await registerKostentraegerRoutes(fastify);
  await registerLeistungskomplexeRoutes(fastify);
  await registerConsentGateRoutes(fastify);
  await registerGkvDirectoryRoutes(fastify);
  await registerAddressRoutes(fastify);
  await registerPatientDocumentsRoutes(fastify);
}

export {
  PatientsService,
  StaffService,
  ContractsService,
  KostentraegerService,
  LeistungskomplexeService,
  AnnexService,
} from "./services/index.js";
