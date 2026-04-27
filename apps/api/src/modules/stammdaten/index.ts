import { registerPatientRoutes } from "./routes/patients.js";

export async function registerStammdatenModule(fastify: any) {
  // Register all stammdaten routes
  await registerPatientRoutes(fastify);
}

export { PatientsService } from "./services/patients.js";
