import { registerAdminRoutes } from "./routes/admin.js";

export async function registerAdminModule(fastify: any) {
  await registerAdminRoutes(fastify);
}

export { requireSuperAdmin } from "./middleware/requireSuperAdmin.js";
export { recordAuditLog } from "./services/audit.service.js";
