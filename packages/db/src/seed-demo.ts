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

console.log("🌱 Running staging demo seed...");

// Idempotent tenant upsert
await db
  .insert(schema.tenants)
  .values({
    id: TENANT_ID,
    name: "Test Pflegedienst",
    slug: "test-pflegedienst",
    bundesland: "NRW",
    ikNummer: "123456789",
  })
  .onConflictDoNothing();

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
    firstName: "Demo",
    lastName: "Board",
    role: "admin",
    active: true,
  });
  console.log(`✅ Board demo user created: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} else {
  console.log(`ℹ️  Board demo user already exists: ${DEMO_EMAIL}`);
}

// Fuhrparkverwaltung
const demoVehicles: schema.NewVehicle[] = [
  {
    tenantId: TENANT_ID,
    name: "VW Caddy",
    licensePlate: "NRW-A123",
    type: "transporter",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Mercedes Vito",
    licensePlate: "NRW-B456",
    type: "transporter",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "E-Bike",
    licensePlate: "NRW-E789",
    type: "e-bike",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Fahrrad",
    licensePlate: "NRW-F012",
    type: "fahrrad",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Opel Combo",
    licensePlate: "NRW-C789",
    type: "transporter",
    status: "active",
  },
];
await db.insert(schema.vehicles).values(demoVehicles).onConflictDoNothing();

await client.end();
