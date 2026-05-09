import { scryptSync, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import { eq } from "drizzle-orm";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "test-tenant-001";
const DEMO_EMAIL = "board@aivio.test";
const DEMO_PASSWORD = "AivioDemo2026!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

async function runSeed() {
  console.log("🌱 Running staging demo seed...");

  // Idempotent tenant upsert
  await db
    .insert(schema.tenants)
    .values({
      id: TENANT_ID,
      name: "Mein Pflegedienst",
      slug: "mein-pflegedienst",
      bundesland: "NRW",
      ikNummer: "987654321",
    })
    .onConflictDoUpdate({
      target: schema.tenants.id,
      set: {
        name: "Mein Pflegedienst",
        slug: "mein-pflegedienst",
        bundesland: "NRW",
        ikNummer: "987654321",
        updatedAt: new Date(),
      },
    });

  // Idempotent user upsert
  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, DEMO_EMAIL))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(schema.users).values({
      tenantId: TENANT_ID,
      email: DEMO_EMAIL,
      passwordHash: hashPassword(DEMO_PASSWORD),
      firstName: "Max",
      lastName: "Mustermann",
      role: "admin",
      active: true,
    });
    console.log(`✅ Board demo user created: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } else {
    console.log(`ℹ️  Board demo user already exists: ${DEMO_EMAIL}`);
  }
}

runSeed()
  .catch(console.error)
  .finally(async () => {
    await client.end();
  });

