import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";

<<<<<<< HEAD
const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, "../migrations");

console.log("Running migrations from:", migrationsFolder);
await migrate(db, { migrationsFolder });
console.log("Migrations complete.");

await client.end();
=======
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
];

export async function runMigrations(connectionString: string): Promise<void> {
  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client);
  for (const sql of REPAIR_SQL) {
    try {
      await client.unsafe(sql);
    } catch (e) {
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
>>>>>>> develop
