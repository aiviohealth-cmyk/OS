import { registerPatientRoutes } from "./routes/patients.js";
import { registerPatientContactRoutes } from "./routes/patient_contacts.js";
import { registerTenantSettingsRoutes } from "./routes/tenant-settings.js";
import { registerPrivatleistungenRoutes } from "./routes/tenant-settings-privatleistungen.js";
import { registerPunktwertRoutes } from "./routes/tenant-settings-punktwerte.js";
import { registerStaffRoutes } from "./routes/staff.js";
import { registerContractRoutes } from "./routes/contracts.js";
import { registerKostentraegerRoutes } from "./routes/kostentraeger.js";
import { registerLeistungskomplexeRoutes } from "./routes/leistungskomplexe.js";
import { registerConsentGateRoutes } from "./routes/consent-gates.js";
import { registerGkvDirectoryRoutes } from "./routes/gkvDirectory.js";
import { registerAddressRoutes } from "./routes/address.js";
import { registerPatientDocumentsRoutes } from "./routes/patient-documents.js";
import { registerDoctorsRoutes } from "./routes/doctors.js";
import { registerPflegegradVerlaufRoutes } from "./routes/pflegegrad_verlauf.js";
import { registerHkpVerordnungenRoutes } from "./routes/hkp-verordnungen.js";
import { registerPatientAssessmentsRoutes } from "./routes/patient-assessments.js";
import { registerLeistungsgrundlagenRoutes } from "./routes/leistungsgrundlagen.js";
import { registerPatientKostentraegerRoutes } from "./routes/patient-kostentraeger.js";
import { registerStaffQualificationsRoutes } from "./routes/staff-qualifications.js";
import { registerEmployeeDocumentsRoutes } from "./routes/employee-documents.js";
import { registerPatientCarePeriodsRoutes } from "./routes/patient-care-periods.js";
import { registerCareInterruptionsRoutes } from "./routes/care-interruptions.js";
import { registerDoctorsDirectoryRoutes } from "./routes/doctorsDirectory.js";
import fahrzeugeRoutes from "./routes/fahrzeuge/index.js";

export async function registerStammdatenModule(fastify: any) {
  await registerTenantSettingsRoutes(fastify);
  await registerPrivatleistungenRoutes(fastify);
  await registerPunktwertRoutes(fastify);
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
  await registerDoctorsRoutes(fastify);
  await registerPflegegradVerlaufRoutes(fastify);
  await registerHkpVerordnungenRoutes(fastify);
  await registerPatientAssessmentsRoutes(fastify);
  await registerLeistungsgrundlagenRoutes(fastify);
  await registerPatientKostentraegerRoutes(fastify);
  await registerStaffQualificationsRoutes(fastify);
  await registerEmployeeDocumentsRoutes(fastify);
  await registerPatientCarePeriodsRoutes(fastify);
  await registerCareInterruptionsRoutes(fastify);
  await registerDoctorsDirectoryRoutes(fastify);
  await fastify.register(fahrzeugeRoutes, { prefix: "/fahrzeuge" });
}

export {
  PatientsService,
  StaffService,
  ContractsService,
  KostentraegerService,
  LeistungskomplexeService,
  AnnexService,
} from "./services/index.js";
