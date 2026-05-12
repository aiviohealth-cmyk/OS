import type { FastifyInstance } from "fastify";
import { registerKostentraegerRoutes } from "./kostentraeger.js";
import { registerGkvDirectoryRoutes } from "./gkvDirectory.js";
import { registerAddressRoutes } from "./address.js";
import { registerPatientRoutes } from "./patients.js";
import { registerPflegegradVerlaufRoutes } from "./pflegegrad_verlauf.js";
import { registerHkpVerordnungenRoutes } from "./hkp-verordnungen.js";

export async function registerStammdatenRoutes(fastify: FastifyInstance) {
  await registerKostentraegerRoutes(fastify);
  await registerGkvDirectoryRoutes(fastify);
  await registerAddressRoutes(fastify);
  await registerPatientRoutes(fastify);
  await registerPflegegradVerlaufRoutes(fastify);
  await registerHkpVerordnungenRoutes(fastify);
}
