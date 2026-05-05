import Fastify, { type FastifyRequest, type FastifyReply } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { registerAuthModule } from "./modules/auth/index.js";
import { registerStammdatenModule } from "./modules/stammdaten/index.js";
import { registerEventsRoutes } from "./modules/events/index.js";
import { registerBillingModule } from "./modules/billing/index.js";
import { registerDashboardRoutes } from "./modules/dashboards/index.js";
import { registerDocumentationRoutes } from "./modules/documentation/index.js";
import { registerVoiceRoutes } from "./modules/voice/index.js";
import { registerToursModule } from "./modules/tours/index.js";
import { registerEmailModule } from "./modules/email/index.js";
import { registerKvModule } from "./modules/kv/index.js";
import { registerDienstplanungModule } from "./modules/dienstplanung/index.js";
import { registerSessionsModule } from "./modules/sessions/index.js";
import { registerZusatzleistungenModule } from "./modules/zusatzleistungen/index.js";
import { registerTiModule } from "./modules/ti/index.js";
import { registerOnboardingModule } from "./modules/onboarding/index.js";
import { registerSelfServiceModule } from "./modules/self-service/index.js";
import { registerTasksRoutes } from "./modules/tasks/index.js";
import { registerUsersRoutes } from "./modules/users/index.js";
import { registerDemoRoutes } from "./modules/demo/routes.js";
import { registerReportingModule } from "./modules/reporting/index.js";
import { dunningService } from "./modules/billing/index.js";
import { db } from "@aivio/db";
import { tenants, eq } from "@aivio/db";

const isDev = process.env["NODE_ENV"] === "development";

const app = Fastify({
  logger: isDev
    ? {
        level: process.env["LOG_LEVEL"] ?? "debug",
        transport: { target: "pino-pretty" },
      }
    : {
        level: process.env["LOG_LEVEL"] ?? "info",
      },
});

// Security & middleware
await app.register(helmet);
await app.register(cors, {
  origin: process.env["APP_URL"] ?? "http://localhost:3000",
  credentials: true,
});
await app.register(rateLimit, {
  max: 100,
  timeWindow: "1 minute",
});
const jwtSecret = process.env["JWT_SECRET"];
if (!jwtSecret) throw new Error("JWT_SECRET is required");
await app.register(jwt, { secret: jwtSecret });

// JWT authenticate decorator — used by all protected route handlers via onRequest
app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.send(err);
  }
});

// Health check
app.get("/health", async () => {
  return { status: "ok", version: process.env["npm_package_version"] ?? "0.0.1" };
});

// Internal: manually trigger the dunning job (no public auth — restrict at infra level)
app.post("/internal/billing/dunning/trigger", async (request, reply) => {
  const secret = process.env["INTERNAL_JOB_SECRET"];
  if (secret && request.headers["x-internal-secret"] !== secret) {
    return reply.status(403).send({ error: "Forbidden" });
  }
  const allTenants = await db.select({ id: tenants.id }).from(tenants).where(eq(tenants.active, true));
  const results = await Promise.allSettled(
    allTenants.map((t) => dunningService.runDailyDunningJob(t.id))
  );
  const summary = results.map((r, i) => ({
    tenantId: allTenants[i]?.id,
    status: r.status,
    value: r.status === "fulfilled" ? r.value : String((r as PromiseRejectedResult).reason),
  }));
  return reply.send({ triggered: allTenants.length, summary });
});

// Register modules
await registerAuthModule(app);
await registerStammdatenModule(app);
await registerBillingModule(app);
await registerEventsRoutes(app);
await registerDashboardRoutes(app);
await registerDocumentationRoutes(app);
await registerVoiceRoutes(app);
await registerToursModule(app);
await registerEmailModule(app);
await registerKvModule(app);
await registerDienstplanungModule(app);
await registerSessionsModule(app);
await registerZusatzleistungenModule(app);
await registerTiModule(app);
await registerOnboardingModule(app);
await registerSelfServiceModule(app);
await registerTasksRoutes(app);
await registerUsersRoutes(app);
await registerDemoRoutes(app);
await registerReportingModule(app);

// Start server
const PORT = Number(process.env["PORT"] ?? 3001);
const HOST = process.env["HOST"] ?? "0.0.0.0";

try {
  await app.listen({ port: PORT, host: HOST });
  app.log.info(`Aivio API running on ${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
