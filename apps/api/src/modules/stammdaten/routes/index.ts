import type { FastifyInstance } from "fastify";
import { registerKostentraegerRoutes } from "./kostentraeger.js";
import { registerGkvDirectoryRoutes } from "./gkvDirectory.js";
import { registerAddressRoutes } from "./address.js";
import fahrzeugeRoutes from "./fahrzeuge/index.js";
import { registerTenantSettingsRoutes } from "./tenant-settings.js";
import { registerPrivatleistungenRoutes } from "./tenant-settings-privatleistungen.js";
import { registerLeistungsgrundlagenRoutes } from "./leistungsgrundlagen.js";
import { registerPatientRoutes } from "./patients.js";
import { registerPflegegradVerlaufRoutes } from "./pflegegrad_verlauf.js";
import { registerHkpVerordnungenRoutes } from "./hkp-verordnungen.js";
import { registerPatientAssessmentsRoutes } from "./patient-assessments.js";
import { registerPatientKostentraegerRoutes } from "./patient-kostentraeger.js";

export async function registerStammdatenRoutes(fastify: FastifyInstance) {
  await registerKostentraegerRoutes(fastify);
  await registerGkvDirectoryRoutes(fastify);
  await registerAddressRoutes(fastify);
  await fastify.register(fahrzeugeRoutes, { prefix: "/fahrzeuge" });
  await registerTenantSettingsRoutes(fastify);
  await registerPrivatleistungenRoutes(fastify);
  await registerLeistungsgrundlagenRoutes(fastify);
  await registerPatientRoutes(fastify);
  await registerPflegegradVerlaufRoutes(fastify);
  await registerHkpVerordnungenRoutes(fastify);
  await registerPatientAssessmentsRoutes(fastify);
  await registerPatientKostentraegerRoutes(fastify);
}
