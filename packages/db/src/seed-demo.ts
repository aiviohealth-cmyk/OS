import { scryptSync, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import { eq, sql } from "drizzle-orm";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "sonnenschein-demo-001";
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
  .onConflictDoUpdate({
    target: schema.tenants.id,
    set: {
      name: "Test Pflegedienst",
      slug: "test-pflegedienst",
      bundesland: "NRW",
      ikNummer: "123456789",
    },
  });

// Idempotent tenant_config upsert (organization details)
await db
  .insert(schema.tenantConfig)
  .values({
    tenantId: TENANT_ID,
    strasseHausnummer: "Musterstraße 123",
    plzOrt: "10115 Berlin",
    telefon: "+49 30 12345678",
    email: "info@pflege-demo.de",
    datenschutzbeauftragterName: "Max Mustermann",
    datenschutzbeauftragterEmail: "dsb@pflege-demo.de",
  })
  .onConflictDoUpdate({
    target: schema.tenantConfig.tenantId,
    set: {
      strasseHausnummer: "Musterstraße 123",
      plzOrt: "10115 Berlin",
      telefon: "+49 30 12345678",
      email: "info@pflege-demo.de",
      datenschutzbeauftragterName: "Max Mustermann",
      datenschutzbeauftragterEmail: "dsb@pflege-demo.de",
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
await db
  .insert(schema.vehicles)
  .values(demoVehicles)
  .onConflictDoUpdate({
    target: schema.vehicles.licensePlate,
    set: {
      name: sql`excluded.name`,
      type: sql`excluded.type`,
      status: sql`excluded.status`,
    },
  });

// GKV directory seeding (idempotent)
const existingGkv = await db
  .select({ id: schema.gkvDirectory.id })
  .from(schema.gkvDirectory)
  .limit(1);
if (existingGkv.length === 0) {
  const gkvEntries: (typeof schema.gkvDirectory.$inferInsert)[] = [
    { name: "AOK Bayern", type: "AOK" },
    { name: "AOK Rheinland/Hamburg", type: "AOK" },
    { name: "AOK NordWest", type: "AOK" },
    { name: "AOK Nordost", type: "AOK" },
    { name: "AOK Baden-Württemberg", type: "AOK" },
    { name: "AOK Sachsen-Anhalt", type: "AOK" },
    { name: "AOK PLUS", type: "AOK" },
    { name: "AOK Hessen", type: "AOK" },
    { name: "AOK Niedersachsen", type: "AOK" },
    { name: "Techniker Krankenkasse", shortName: "TK", ikNummer: "261101220", type: "TK" },
    { name: "Barmer", ikNummer: "260400397", type: "Barmer" },
    { name: "DAK-Gesundheit", ikNummer: "260600352", type: "DAK" },
    {
      name: "KKH – Kaufmännische Krankenkasse",
      shortName: "KKH",
      ikNummer: "260900782",
      type: "KKH",
    },
    {
      name: "HEK – Hanseatische Krankenkasse",
      shortName: "HEK",
      ikNummer: "260101220",
      type: "HEK",
    },
    { name: "HMK – Heimat Krankenkasse", shortName: "HMK", ikNummer: "260310358", type: "HMK" },
    { name: "Pronova BKK", type: "BKK" },
    { name: "Siemens BKK", type: "BKK" },
    { name: "Bosch BKK", type: "BKK" },
    { name: "mhplus BKK", type: "BKK" },
    { name: "vivida BKK", type: "BKK" },
    { name: "BIG direkt gesund", type: "BIG" },
    { name: "hkk – Handelskrankenkasse", shortName: "hkk", type: "hkk" },
    { name: "IKK Classic", type: "IKK" },
    { name: "IKK Südwest", type: "IKK" },
    { name: "BKK VBU", type: "BKK" },
    { name: "BKK ProVita", type: "BKK" },
    { name: "Audi BKK", type: "BKK" },
    { name: "BKK Mobil Oil", type: "BKK" },
    { name: "BKK firmus", type: "BKK" },
    { name: "energie-BKK", type: "BKK" },
    { name: "Debeka BKK", type: "BKK" },
    { name: "Handelskrankenkasse", shortName: "hkk", type: "BKK" },
  ];
  await db.insert(schema.gkvDirectory).values(gkvEntries);
  console.log(`Seeded ${gkvEntries.length} GKV entries`);
} else {
  console.log("GKV directory already seeded, skipping");
}

await client.end();
