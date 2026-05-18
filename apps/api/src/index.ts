import { runMigrations } from "@aivio/db";
import Fastify, { type FastifyRequest, type FastifyReply } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import cron from "node-cron";
import * as fs from "node:fs/promises";
import * as nodePath from "node:path";
import { registerAuthModule } from "./modules/auth/index.js";
import { registerStammdatenModule } from "./modules/stammdaten/index.js";
import { LOCAL_UPLOADS_DIR } from "./modules/documentation/services/storage.js";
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
import { registerSessionsModule } from "./modules/sessions/index.js";
import { registerZusatzleistungenModule } from "./modules/zusatzleistungen/index.js";
import { registerTiModule } from "./modules/ti/index.js";
import { registerLeistungsplanungModule } from "./modules/leistungsplanung/index.js";
import { registerOnboardingModule } from "./modules/onboarding/index.js";
import { registerSelfServiceModule } from "./modules/self-service/index.js";
import { registerUsersModule } from "./modules/users/index.js";
import { registerSubTenantsModule } from "./modules/sub-tenants/index.js";
import { registerImportModule } from "./modules/import/index.js";
import { registerTenantGroupsModule } from "./modules/tenant-groups/index.js";
import { registerReportsModule } from "./modules/reports/index.js";
import { registerReportingModule } from "./modules/reporting/index.js";
import { EmailDispatchService } from "./modules/email/services/email-dispatch.service.js";

const emailDispatchService = new EmailDispatchService();

const isDev = process.env["NODE_ENV"] === "development";

// Run DB migrations on startup so they are always applied before serving traffic.
const dbUrl = process.env["DATABASE_URL"];
if (!dbUrl) throw new Error("DATABASE_URL is required");
await runMigrations(dbUrl);

// Schema patch: ensure composite-ID columns exist regardless of migration tracking state.
// Drizzle may record a migration as applied even when the schema change didn't persist
// (e.g. if the PostgreSQL volume was recreated after the migration ran). These guards
// are fully idempotent and safe to run on every startup.
{
  const { db: patchDb } = await import("@aivio/db");
  const { sql } = await import("@aivio/db");
  await patchDb.execute(sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tenant_number SERIAL`);
  await patchDb.execute(sql`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tenants_tenant_number_unique'
      ) THEN
        ALTER TABLE tenants ADD CONSTRAINT tenants_tenant_number_unique UNIQUE (tenant_number);
      END IF;
    END $$
  `);
  await patchDb.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_number INTEGER`);
  await patchDb.execute(sql`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_employee_tenant_unique'
      ) THEN
        ALTER TABLE users ADD CONSTRAINT users_employee_tenant_unique UNIQUE (tenant_id, employee_number);
      END IF;
    END $$
  `);
  await patchDb.execute(sql`
    WITH ranked AS (
      SELECT id, tenant_id,
        ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY created_at) AS rn
      FROM users WHERE employee_number IS NULL
    )
    UPDATE users SET employee_number = ranked.rn::integer
    FROM ranked WHERE users.id = ranked.id
  `);
  await patchDb.execute(sql`
    CREATE OR REPLACE FUNCTION assign_employee_number()
    RETURNS TRIGGER AS $$
    BEGIN
      IF NEW.employee_number IS NULL THEN
        SELECT COALESCE(MAX(employee_number), 0) + 1
        INTO NEW.employee_number
        FROM users WHERE tenant_id = NEW.tenant_id;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `);
  await patchDb.execute(sql`DROP TRIGGER IF EXISTS trg_assign_employee_number ON users`);
  await patchDb.execute(sql`
    CREATE TRIGGER trg_assign_employee_number
    BEFORE INSERT ON users
    FOR EACH ROW EXECUTE FUNCTION assign_employee_number()
  `);
  // 0016_dsgvo_consent was missing from journal; guard ensures it applies even if Drizzle skips it
  await patchDb.execute(
    sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS consent_given_at timestamptz`
  );
  // Retry cap column added post-initial migration; idempotent guard
  await patchDb.execute(
    sql`ALTER TABLE email_sequence_logs ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0`
  );
  // Guard: privatleistungen table (migration 0054)
  await patchDb.execute(sql`
    CREATE TABLE IF NOT EXISTS privatleistungen (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      unit_type TEXT NOT NULL DEFAULT 'einsatz',
      base_price_cents INTEGER NOT NULL DEFAULT 0,
      time_minutes INTEGER,
      is_aktiviert BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
  await patchDb.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_privatleistungen_tenant_id ON privatleistungen(tenant_id)
  `);
  // Guard: datenschutzbeauftragter columns on tenant_config (migration 0020)
  await patchDb.execute(sql`
    ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS datenschutzbeauftragter_name VARCHAR(200)
  `);
  await patchDb.execute(sql`
    ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS datenschutzbeauftragter_email VARCHAR(255)
  `);
  // Guard: leistungsgrundlagen column on tenant_config (migration 0054)
  await patchDb.execute(sql`
    ALTER TABLE tenant_config
    ADD COLUMN IF NOT EXISTS leistungsgrundlagen TEXT[] NOT NULL DEFAULT ARRAY['sgb_xi', 'sgb_v']::TEXT[]
  `);
  // Guard: logo_url column on tenant_config (migration 0020)
  await patchDb.execute(sql`
    ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS logo_url TEXT
  `);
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
await app.register(multipart, {
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max (covers imports, logos, and documents)
  },
});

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

// Local file uploads — active only when S3 is not configured (e.g. staging without S3 creds)
app.get("/api/v1/uploads/*", async (request: FastifyRequest, reply: FastifyReply) => {
  const key = (request.params as Record<string, string>)["*"] ?? "";
  const safePath = nodePath.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = nodePath.join(LOCAL_UPLOADS_DIR, safePath);
  try {
    const [content, contentType] = await Promise.all([
      fs.readFile(filePath),
      fs.readFile(`${filePath}.type`, "utf-8").catch(() => "application/octet-stream"),
    ]);
    reply.header("Cache-Control", "public, max-age=31536000, immutable");
    return reply.type(contentType).send(content);
  } catch {
    return reply.code(404).send({ error: "Not found" });
  }
});

// Email sequence dispatch: runs every minute to find and send due scheduled emails.
cron.schedule(
  "* * * * *",
  async () => {
    try {
      const result = await emailDispatchService.dispatchDueEmails();
      if (result.sent > 0 || result.failed > 0) {
        app.log.info(
          { sent: result.sent, failed: result.failed, skipped: result.skipped },
          "Email dispatch tick"
        );
      }
    } catch (err) {
      app.log.error({ err }, "Email dispatch cron failed");
    }
  },
  { timezone: "UTC" }
);

// Register modules
await registerAuthModule(app);
await registerStammdatenModule(app);
await registerBillingModule(app);
await registerEventsRoutes(app);
await registerDashboardRoutes(app);
await registerDocumentationRoutes(app);
await registerVoiceRoutes(app);
await registerToursModule(app);
await registerEmailModule(app, emailDispatchService);
await registerKvModule(app);
await registerDienstplanungModule(app);
await registerStripeModule(app);
await registerSessionsModule(app);
await registerZusatzleistungenModule(app);
await registerTiModule(app);
await registerLeistungsplanungModule(app);
await registerOnboardingModule(app);
await registerSelfServiceModule(app);
await registerUsersModule(app);
await registerSubTenantsModule(app);
await registerImportModule(app);
await registerTenantGroupsModule(app);
await registerReportsModule(app);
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
