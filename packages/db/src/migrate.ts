import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, "../migrations");

// Idempotent column repairs — run before Drizzle so missing columns never block startup.
// Covers cases where __drizzle_migrations has a hash recorded but the SQL never applied.
const REPAIR_SQL = [
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token text",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token_expires_at timestamptz",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS screenshot_opt_in boolean NOT NULL DEFAULT false",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_number integer",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tenant_number integer",
  // RBAC: roles[] column — lost in merge conflict (GRAAAAAA-1914 root cause)
  "ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'pflegehilfe'",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS roles user_role[] NOT NULL DEFAULT ARRAY[]::user_role[]",
  // Stripe billing columns (0018_stripe_billing.sql) — may not have applied on staging DB
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN CREATE TYPE subscription_status AS ENUM('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused'); END IF; END $$",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_status subscription_status",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS grace_period_end timestamptz",
  // Set trialing for any tenants with null subscription_status so billing middleware allows access
  "UPDATE tenants SET subscription_status = 'trialing', trial_ends_at = now() + INTERVAL '365 days' WHERE subscription_status IS NULL",
];

export async function runMigrations(connectionString: string): Promise<void> {
  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client);
  for (const sql of REPAIR_SQL) {
    try {
      await client.unsafe(sql);
    } catch (_e) {
      // ignore — column already exists or table not yet created (will be handled by migrations)
    }
  }
  await migrate(db, { migrationsFolder });
  await client.end();
}

// Script entrypoint: node packages/db/dist/migrate.js
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) throw new Error("DATABASE_URL is required");
  console.log("Running migrations from:", migrationsFolder);
  await runMigrations(connectionString);
  console.log("Migrations complete.");
}
