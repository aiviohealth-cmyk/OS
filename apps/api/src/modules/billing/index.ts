import { FastifyInstance } from "fastify";
import { serviceRecordsRoutes } from "./routes/service-records.js";

export async function registerBillingModule(fastify: FastifyInstance) {
  console.log("📋 Registering Billing Module (Abrechnungs-Modul)...");

  // Register service records routes
  await fastify.register(async (instance) => {
    await serviceRecordsRoutes(instance);
  });

  console.log("✅ Billing Module registered");
}

export { serviceRecordService } from "./services/service-records.js";
