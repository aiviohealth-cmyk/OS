import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
import { registerStripeModule } from "./modules/stripe/index.js";
import { requireActiveBilling } from "./middleware/requireActiveBilling.js";

const isDev = process.env["NODE_ENV"] === "development";

// Run DB migrations on startup so they are always applied before serving traffic.
const dbUrl = process.env["DATABASE_URL"];
if (!dbUrl) throw new Error("DATABASE_URL is required");
{
  const client = postgres(dbUrl, { max: 1 });
  const db = drizzle(client);
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const migrationsFolder = path.resolve(__dirname, "../../packages/db/migrations");
  await migrate(db, { migrationsFolder });
  await client.end();
}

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

// Billing gate — returns HTTP 402 for tenants with expired subscription/trial.
// Exempt: /api/auth/*, /api/billing/*, /api/webhooks/*, /health
app.addHook("preHandler", requireActiveBilling);

// Health check
app.get("/health", async () => {
  return { status: "ok", version: process.env["npm_package_version"] ?? "0.0.1" };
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
await registerStripeModule(app);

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
