import { registerPatientRoutes } from "./routes/patients.js";
import { registerStaffRoutes } from "./routes/staff.js";
import { registerContractRoutes } from "./routes/contracts.js";
import { registerKostentraegerRoutes } from "./routes/kostentraeger.js";
import { registerLeistungskomplexeRoutes } from "./routes/leistungskomplexe.js";

export async function registerStammdatenModule(fastify: any) {
  // Register all stammdaten routes
  await registerPatientRoutes(fastify);
  await registerStaffRoutes(fastify);
  await registerContractRoutes(fastify);
  await registerKostentraegerRoutes(fastify);
  await registerLeistungskomplexeRoutes(fastify);
}

export {
  PatientsService,
  StaffService,
  ContractsService,
  KostentraegerService,
  LeistungskomplexeService,
} from "./services/index.js";
