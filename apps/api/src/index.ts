import { runMigrations } from "@orai/db";
import cron from "node-cron";
import { EmailDispatchService } from "./modules/email/services/email-dispatch.service.js";
import { startGkvSyncCron } from "./lib/gkv-sync-cron.js";
import { build } from "./app.js";

// Run DB migrations on startup so they are always applied before serving traffic.
const dbUrl = process.env["DATABASE_URL"];
if (!dbUrl) throw new Error("DATABASE_URL is required");
await runMigrations(dbUrl);

// Schema patch: ensure composite-ID columns exist regardless of migration tracking state.
// Drizzle may record a migration as applied even when the schema change didn't persist
// (e.g. if the PostgreSQL volume was recreated after the migration ran). These guards
// are fully idempotent and safe to run on every startup.
{
  const { db: patchDb } = await import("@orai/db");
  const { sql } = await import("@orai/db");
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

const jwtSecret = process.env["JWT_SECRET"];
if (!jwtSecret) throw new Error("JWT_SECRET is required");

const emailDispatchService = new EmailDispatchService();
const app = await build({ jwtSecret, emailDispatchService });

// GKV Directory Auto-Sync: runs monthly on the 1st at 02:00 UTC
startGkvSyncCron();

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

// Start server
const PORT = Number(process.env["PORT"] ?? 3001);
const HOST = process.env["HOST"] ?? "0.0.0.0";

try {
  await app.listen({ port: PORT, host: HOST });
  app.log.info(`Orai API running on ${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

const shutdown = async (signal: string) => {
  app.log.info({ signal }, "Graceful shutdown initiated");
  await app.close();
  process.exit(0);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  app.log.error({ err: reason }, "Unhandled rejection — logging and recovering");
});

process.on("uncaughtException", (error) => {
  app.log.fatal({ err: error }, "Uncaught exception — shutting down");
  app.close().finally(() => process.exit(1));
});
