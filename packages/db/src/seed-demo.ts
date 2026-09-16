import { randomBytes, scryptSync } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { endAllPools } from "./client.js";
import * as schema from "./schema/index.js";
import seedDienstplanungDemo from "./seeds/dienstplanung-demo.js";
import { seedDoctorsDirectory } from "./seeds/doctorsDirectory.js";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "sonnenschein-demo-001";
const DEMO_EMAIL = "board@aivio.test";
const DEMO_PASSWORD = "AivioDemo2026!";

// DB connection retry logic — prevents ECONNREFUSED errors (GRAAAAAA-7457)
async function connectWithRetry(maxRetries: number = 10, delayMs: number = 2000): Promise<void> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await client.unsafe("SELECT 1");
      console.log(`✅ Database connection successful (attempt ${attempt}/${maxRetries})`);
      return;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (attempt === maxRetries) {
        console.error(`❌ Database connection failed after ${maxRetries} attempts:`, errorMsg);
        throw error;
      }
      console.log(
        `⏳ Database connection attempt ${attempt}/${maxRetries} failed: ${errorMsg}. Retrying in ${delayMs}ms...`
      );
      await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Database connection failed");
}
const NRW_LK_DATA = [
  {
    bundesland: "NW",
    lkNumber: "01a",
    name: "Grundpflege - Teilleistung - Körperpflege",
    sgbType: "XI" as const,
    basePriceCents: 2845,
    timeMinutes: 25,
  },
  {
    bundesland: "NW",
    lkNumber: "01b",
    name: "Grundpflege - Teilleistung - Kontinenzförderung",
    sgbType: "XI" as const,
    basePriceCents: 1490,
    timeMinutes: 10,
  },
  {
    bundesland: "NW",
    lkNumber: "02",
    name: "Grundpflege - Vollleistung",
    sgbType: "XI" as const,
    basePriceCents: 4840,
    timeMinutes: 45,
  },
  {
    bundesland: "NW",
    lkNumber: "03a",
    name: "Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel",
    sgbType: "XI" as const,
    basePriceCents: 2345,
    timeMinutes: 15,
  },
  {
    bundesland: "NW",
    lkNumber: "03b",
    name: "Behandlungspflege - Kompressionstherapie, Wundbehandlung",
    sgbType: "XI" as const,
    basePriceCents: 2890,
    timeMinutes: 20,
  },
  {
    bundesland: "NW",
    lkNumber: "03c",
    name: "Behandlungspflege - Katheteraustausch, Stomaversorgung",
    sgbType: "XI" as const,
    basePriceCents: 3450,
    timeMinutes: 25,
  },
  {
    bundesland: "NW",
    lkNumber: "04a",
    name: "Hauswirtschaftliche Versorgung - Reinigung Wohnung",
    sgbType: "XI" as const,
    basePriceCents: 1995,
    timeMinutes: 25,
  },
  {
    bundesland: "NW",
    lkNumber: "04b",
    name: "Hauswirtschaftliche Versorgung - Wäscheversorgung",
    sgbType: "XI" as const,
    basePriceCents: 1345,
    timeMinutes: 15,
  },
  {
    bundesland: "NW",
    lkNumber: "04c",
    name: "Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln",
    sgbType: "XI" as const,
    basePriceCents: 1595,
    timeMinutes: 20,
  },
  {
    bundesland: "NW",
    lkNumber: "04d",
    name: "Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten",
    sgbType: "XI" as const,
    basePriceCents: 1795,
    timeMinutes: 20,
  },
  {
    bundesland: "NW",
    lkNumber: "05a",
    name: "Betreuung - Beaufsichtigung & Anleitung (grundsätzlich)",
    sgbType: "XI" as const,
    basePriceCents: 1445,
    timeMinutes: 15,
  },
];

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

console.log("🌱 Running staging demo seed...");

// Establish DB connection with retry logic
await connectWithRetry();

// REPAIR_SQL-0082: patients metadata columns — ADD COLUMN IF NOT EXISTS so this is idempotent.
// These columns have repeatedly failed to apply via REPAIR_SQL in migrate.ts (silent failure).
// Running here via kubectl exec inside the live API pod gives us visible logs + a hard exit on failure.
console.log("🔧 Applying patients-0082 column repair...");
for (const repairSql of [
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS schluessel_nummer TEXT",
  `ALTER TABLE patients ADD COLUMN IF NOT EXISTS "sprach_präferenz" TEXT DEFAULT 'de'`,
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS besuchs_hinweise TEXT",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS diagnoses JSONB",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS spoken_languages TEXT[] DEFAULT ARRAY[]::TEXT[]",
]) {
  try {
    await client.unsafe(repairSql);
    console.log("  ✅", repairSql.slice(0, 60));
  } catch (e) {
    console.error("  ❌ REPAIR FAILED:", repairSql, e);
  }
}
// Verify: do a SELECT that references all 4 columns — hard exit if still failing
try {
  await client.unsafe(
    `SELECT id, schluessel_nummer, "sprach_präferenz", besuchs_hinweise, diagnoses FROM patients LIMIT 0`
  );
  console.log("✅ patients-0082 columns verified");
} catch (e) {
  console.error("❌ patients-0082 verification failed — columns still missing:", e);
  process.exit(1);
}

// REPAIR_SQL-0127: TI connectivity columns on tenants — migration 0127 records as applied in drizzle
// journal but ALTER TABLE did not execute on staging DB. Idempotent ADD COLUMN IF NOT EXISTS fix.
console.log("🔧 Applying tenants-0127 TI connectivity column repair...");
for (const repairSql of [
  `DO $$ BEGIN CREATE TYPE ti_gateway_provider AS ENUM ('rise', 'famedly', 'akquinet', 'eigener'); EXCEPTION WHEN duplicate_object THEN null; END $$`,
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS kim_address varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS ti_gateway_provider ti_gateway_provider",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS smcb_card_id varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS approved_kassen jsonb DEFAULT '[]'::jsonb",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_name varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_ik varchar(9)",
]) {
  try {
    await client.unsafe(repairSql);
    console.log("  ✅", repairSql.slice(0, 80));
  } catch (e) {
    console.error("  ❌ REPAIR FAILED:", repairSql, e);
  }
}
try {
  await client.unsafe(
    "SELECT id, kim_address, ti_gateway_provider, smcb_card_id, approved_kassen, billing_agency_name, billing_agency_ik FROM tenants LIMIT 0"
  );
  console.log("✅ tenants-0127 columns verified");
} catch (e) {
  console.error("❌ tenants-0127 verification failed — columns still missing:", e);
  process.exit(1);
}

// Idempotent NRW LK catalog seed — ensures leistungskomplexe is never empty
for (const lk of NRW_LK_DATA) {
  await db
    .insert(schema.leistungskomplexe)
    .values({
      bundesland: lk.bundesland,
      lkNumber: lk.lkNumber,
      name: lk.name,
      sgbType: lk.sgbType,
      basePriceCents: lk.basePriceCents,
      timeMinutes: lk.timeMinutes,
      validFrom: "2024-01-01",
    })
    .onConflictDoNothing();
}
console.log(`✅ NRW LK catalog seeded (${NRW_LK_DATA.length} entries)`);

// Seed qualifikationskatalog (Qualifikations-Pill-Katalog, NRW) — idempotent
const QUALIFIKATIONSKATALOG_NRW = [
  { code: "PPFK", langform: "Palliativ Pflegefachkraft", pillColorFamily: "red", pillTextColor: "#B83A3A", pillBgColor: "#7C2727", pillBgTint: "rgba(184,58,58,.13)", sortOrder: "01" },
  { code: "PFK", langform: "Pflegefachkraft", pillColorFamily: "blue", pillTextColor: "#3D4FAE", pillBgColor: "#2A3878", pillBgTint: "rgba(61,79,174,.13)", sortOrder: "02" },
  { code: "PFA LG3", langform: "Pflegefachassistenz", pillColorFamily: "teal", pillTextColor: "#2A8C8C", pillBgColor: "#1E6363", pillBgTint: "rgba(42,140,140,.13)", sortOrder: "03" },
  { code: "MFA LG3", langform: "Medizinische*r Fachangestellte*r", pillColorFamily: "teal", pillTextColor: "#2A8C8C", pillBgColor: "#1E6363", pillBgTint: "rgba(42,140,140,.13)", sortOrder: "04" },
  { code: "PH LG1", langform: "Pflegehelfer*in (LG1)", pillColorFamily: "gray_dark", pillTextColor: "#4A5468", pillBgColor: "#2F3644", pillBgTint: "rgba(74,84,104,.13)", sortOrder: "05" },
  { code: "PH LG2", langform: "Pflegehelfer*in (LG2)", pillColorFamily: "gray_dark", pillTextColor: "#4A5468", pillBgColor: "#2F3644", pillBgTint: "rgba(74,84,104,.13)", sortOrder: "06" },
  { code: "PA", langform: "Pflegeassistenz", pillColorFamily: "gray_dark", pillTextColor: "#4A5468", pillBgColor: "#2F3644", pillBgTint: "rgba(74,84,104,.13)", sortOrder: "07" },
  { code: "PK", langform: "Pflegekraft", pillColorFamily: "gray_dark", pillTextColor: "#4A5468", pillBgColor: "#2F3644", pillBgTint: "rgba(74,84,104,.13)", sortOrder: "08" },
  { code: "HWK", langform: "Hauswirtschaftskraft", pillColorFamily: "yellow", pillTextColor: "#B87A1A", pillBgColor: "#7A4F0E", pillBgTint: "rgba(184,122,26,.13)", sortOrder: "09" },
  { code: "BK", langform: "Betreuungskraft", pillColorFamily: "purple", pillTextColor: "#A0357A", pillBgColor: "#6E2554", pillBgTint: "rgba(160,53,122,.13)", sortOrder: "10" },
  { code: "AUS", langform: "in Ausbildung", pillColorFamily: "gray", pillTextColor: "#6B7280", pillBgColor: "#374151", pillBgTint: "rgba(107,114,128,.13)", sortOrder: "11" },
  { code: "FSJ-BJD", langform: "FSJ / BFD", pillColorFamily: "gray", pillTextColor: "#6B7280", pillBgColor: "#374151", pillBgTint: "rgba(107,114,128,.13)", sortOrder: "12" },
  { code: "KEINE", langform: "Keine Angabe", pillColorFamily: "neutral", sortOrder: "99" },
];
for (const entry of QUALIFIKATIONSKATALOG_NRW) {
  await db
    .insert(schema.qualifikationskatalog)
    .values({ bundesland: "NW", ...entry } as any)
    .onConflictDoNothing();
}
console.log(`✅ NRW Qualifikationskatalog seeded (${QUALIFIKATIONSKATALOG_NRW.length} entries)`);

// Idempotent tenant upsert
await db
  .insert(schema.tenants)
  .values({
    id: TENANT_ID,
    name: "Pflegedienst Sonnenschein GmbH",
    slug: "sonnenschein-pflegedienst",
    bundesland: "NW",
    ikNummer: "260123456",
  })
  .onConflictDoUpdate({
    target: schema.tenants.id,
    set: {
      name: "Pflegedienst Sonnenschein GmbH",
      bundesland: "NW",
      ikNummer: "260123456",
      // slug absichtlich nicht aktualisieren — bestehenden Slug beibehalten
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

// Idempotent user upsert — resolve effective tenantId from existing board user
const existing = await db
  .select({ id: schema.users.id, tenantId: schema.users.tenantId })
  .from(schema.users)
  .where(eq(schema.users.email, DEMO_EMAIL))
  .limit(1);

let effectiveTenantId = TENANT_ID;

if (existing.length === 0) {
  await db.insert(schema.users).values({
    tenantId: TENANT_ID,
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    firstName: "Michael",
    lastName: "Schumacher",
    role: "admin",
    active: true,
  });
  console.log(`✅ Board demo user created: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} else {
  // Keep the existing tenantId — changing it would break unique constraints on (tenant_id, employee_number)
  effectiveTenantId = existing[0]!.tenantId ?? TENANT_ID;
  console.log(`ℹ️  Board demo user already exists: ${DEMO_EMAIL} (tenant: ${effectiveTenantId})`);
}

// Ensure the effective tenant has the correct display name.
// Only UPDATE (not INSERT) — the tenant must already exist since the board user references it via FK.
// Avoid touching slug to prevent conflicts with other tenants.
await db
  .update(schema.tenants)
  .set({
    name: "Pflegedienst Sonnenschein GmbH",
    bundesland: "NW",
    ikNummer: "260123456",
  })
  .where(eq(schema.tenants.id, effectiveTenantId));
console.log(`✅ Tenant name ensured: Pflegedienst Sonnenschein GmbH (${effectiveTenantId})`);

console.log(`🔑 Seeding demo employees into tenant: ${effectiveTenantId}`);

// Demo-Mitarbeiter mit Rollen (GF, PDL, Pflegekraft)
const demoEmployees = [
  {
    tenantId: effectiveTenantId,
    email: "gf@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Andreas",
    lastName: "Zimmermann",
    role: "admin" as const,
    active: true,
  },
  {
    tenantId: effectiveTenantId,
    email: "pdl@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Petra",
    lastName: "Hoffmann",
    role: "coordinator" as const,
    active: true,
  },
  {
    tenantId: effectiveTenantId,
    email: "pflege@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Julia",
    lastName: "Schmidt",
    role: "caregiver" as const,
    active: true,
  },
];

for (const emp of demoEmployees) {
  await db
    .insert(schema.users)
    .values({ ...emp, roles: [emp.role] })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: {
        tenantId: effectiveTenantId,
        role: emp.role,
        roles: [emp.role],
        passwordHash: emp.passwordHash,
        active: true,
      },
    });
  console.log(
    `✅ Demo employee upserted: ${emp.email} (${emp.role}, tenant: ${effectiveTenantId})`
  );
}

// Fuhrparkverwaltung
const demoVehicles: schema.NewVehicle[] = [
  {
    tenantId: effectiveTenantId,
    name: "VW Caddy",
    licensePlate: "NRW-A123",
    type: "transporter",
    status: "active",
  },
  {
    tenantId: effectiveTenantId,
    name: "Mercedes Vito",
    licensePlate: "NRW-B456",
    type: "transporter",
    status: "active",
  },
  {
    tenantId: effectiveTenantId,
    name: "E-Bike",
    licensePlate: "NRW-E789",
    type: "roller",
    status: "active",
  },
  {
    tenantId: effectiveTenantId,
    name: "Fahrrad",
    licensePlate: "NRW-F012",
    type: "other",
    status: "active",
  },
  {
    tenantId: effectiveTenantId,
    name: "Opel Combo",
    licensePlate: "NRW-C789",
    type: "transporter",
    status: "active",
  },
];
const vehiclePlates = demoVehicles.map((v) => v.licensePlate!);
const existingVehicles = await db
  .select({ id: schema.vehicles.id, licensePlate: schema.vehicles.licensePlate })
  .from(schema.vehicles)
  .where(
    and(
      eq(schema.vehicles.tenantId, effectiveTenantId),
      vehiclePlates.length > 0 ? inArray(schema.vehicles.licensePlate, vehiclePlates) : undefined!
    )
  );
const existingVehiclePlates = new Set(existingVehicles.map((v) => v.licensePlate));

for (const vehicle of demoVehicles) {
  if (existingVehiclePlates.has(vehicle.licensePlate!)) {
    console.log(`ℹ️  Demo vehicle already exists: ${vehicle.name} (${vehicle.licensePlate})`);
  } else {
    await db.insert(schema.vehicles).values(vehicle);
    console.log(`✅ Demo vehicle created: ${vehicle.name} (${vehicle.licensePlate})`);
  }
}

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
    {
      name: "Techniker Krankenkasse",
      shortName: "TK",
      ikNummer: "261101220",
      type: "TK",
    },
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
    {
      name: "HMK – Heimat Krankenkasse",
      shortName: "HMK",
      ikNummer: "260310358",
      type: "HMK",
    },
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

// Seed doctors directory (idempotent)
await seedDoctorsDirectory();

// Kostentraeger seeding ( Pflegekassen, Krankenkassen, Sozialhilfe, Privat )
const existingKostentraeger = await db
  .select({ id: schema.kostentraeger.id })
  .from(schema.kostentraeger)
  .where(eq(schema.kostentraeger.tenantId, effectiveTenantId))
  .limit(1);

if (existingKostentraeger.length === 0) {
  const kostentraegerEntries: (typeof schema.kostentraeger.$inferInsert)[] = [
    {
      tenantId: effectiveTenantId,
      name: "AOK Rheinland/Hamburg",
      ikNummer: "260123456",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "Techniker Krankenkasse",
      ikNummer: "261101220",
      type: "krankenversicherung",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "Barmer",
      ikNummer: "260400397",
      type: "krankenversicherung",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "DAK-Gesundheit",
      ikNummer: "260600352",
      type: "krankenversicherung",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "AOK Baden-Württemberg",
      ikNummer: "260101220",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "AOK NordWest",
      ikNummer: "260201220",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "Knappschaft",
      ikNummer: "261201220",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "Sozialhilfe Träger NRW",
      ikNummer: "260700123",
      type: "sozialhilfe",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "Privatversicherung",
      ikNummer: null,
      type: "privat",
      active: true,
    },
    {
      tenantId: effectiveTenantId,
      name: "BKK VBU",
      ikNummer: "260801220",
      type: "krankenversicherung",
      active: true,
    },
  ];
  await db.insert(schema.kostentraeger).values(kostentraegerEntries);
  console.log(`✅ Seeded ${kostentraegerEntries.length} Kostenträger entries`);
} else {
  console.log("Kostenträger already seeded, skipping");
}

// Teilmandanten (sub-tenants) — seed idempotently by name
const demoSubTenants = [
  { name: "Zentrale Düsseldorf", isActive: true, isDraft: false },
  { name: "Filiale Köln", isActive: true, isDraft: false },
  { name: "Filiale Dortmund", isActive: true, isDraft: false },
];

const subTenantNames = demoSubTenants.map((st) => st.name);
const existingSubTenantRows = await db
  .select({ id: schema.subTenants.id, name: schema.subTenants.name })
  .from(schema.subTenants)
  .where(
    and(
      eq(schema.subTenants.tenantId, effectiveTenantId),
      subTenantNames.length > 0 ? inArray(schema.subTenants.name, subTenantNames) : undefined!
    )
  );
const existingSubTenantMap = new Map(existingSubTenantRows.map((r) => [r.name, r.id]));

for (const st of demoSubTenants) {
  const existingStId = existingSubTenantMap.get(st.name);
  if (!existingStId) {
    await db.insert(schema.subTenants).values({
      tenantId: effectiveTenantId,
      name: st.name,
      isActive: st.isActive,
      isDraft: st.isDraft,
    });
    console.log(`✅ Teilmandant erstellt: ${st.name}`);
  } else {
    await db
      .update(schema.subTenants)
      .set({ isActive: st.isActive, isDraft: st.isDraft })
      .where(eq(schema.subTenants.id, existingStId));
    console.log(`ℹ️  Teilmandant bereits vorhanden: ${st.name}`);
  }
}

// Demo staff data with realistic Vollkostensatz values
console.log("👥 Seeding demo staff with Vollkostensatz fields...");

const demoStaff = [
  {
    tenantId: effectiveTenantId,
    firstName: "Maria",
    lastName: "Schmidt",
    dateOfBirth: "1985-03-15",
    gender: "female",
    phone: "+49 201 1234567",
    email: "maria.schmidt@pflege-demo.de",
    street: "Hauptstraße",
    houseNumber: "42",
    postalCode: "40210",
    city: "Düsseldorf",
    qualifications: ["PFK", "HWK"],
    employmentType: "vollzeit" as const,
    weeklyHours: 40,
    startDate: "2020-01-15",
    salutation: "frau" as const,
    mobilePhone: "+49 151 12345678",
    emergencyContact: {
      name: "Thomas Schmidt",
      relationship: "Ehepartner",
      phone: "+49 201 9876543",
    },
    taxId: "12 345 678 901",
    socialSecurityNumber: "65 270560 K 007",
    taxClass: "1" as const,
    religiousAffiliation: "roman_catholic" as const,
    healthInsurance: "AOK Rheinland",
    iban: "DE89 3704 0044 0532 0130 00",
    bic: "COBADEFFXXX",
    grossSalaryCents: 380000,
  },
  {
    tenantId: effectiveTenantId,
    firstName: "Andreas",
    lastName: "Müller",
    dateOfBirth: "1990-07-22",
    gender: "male",
    phone: "+49 201 2345678",
    email: "andreas.mueller@pflege-demo.de",
    street: "Bahnhofstraße",
    houseNumber: "15",
    postalCode: "40211",
    city: "Düsseldorf",
    qualifications: ["PH LG1"],
    employmentType: "teilzeit" as const,
    weeklyHours: 30,
    startDate: "2021-06-01",
    salutation: "herr" as const,
    mobilePhone: "+49 151 23456789",
    emergencyContact: {
      name: "Sabine Müller",
      relationship: "Ehepartnerin",
      phone: "+49 201 8765432",
    },
    taxId: "23 456 789 012",
    socialSecurityNumber: "12 150790 M 038",
    taxClass: "3" as const,
    religiousAffiliation: "protestant" as const,
    healthInsurance: "Techniker Krankenkasse",
    iban: "DE27 1007 0000 0123 4567 89",
    bic: "DEUTDEDBXXX",
    grossSalaryCents: 280000,
  },
  {
    tenantId: effectiveTenantId,
    firstName: "Julia",
    lastName: "Wagner",
    dateOfBirth: "1995-11-08",
    gender: "female",
    phone: "+49 201 3456789",
    email: "julia.wagner@pflege-demo.de",
    street: "Gartenweg",
    houseNumber: "8",
    postalCode: "40212",
    city: "Düsseldorf",
    qualifications: ["PFK"],
    employmentType: "vollzeit" as const,
    weeklyHours: 38.5,
    startDate: "2019-09-01",
    salutation: "frau" as const,
    mobilePhone: "+49 151 34567890",
    emergencyContact: {
      name: "Michael Wagner",
      relationship: "Bruder",
      phone: "+49 201 7654321",
    },
    taxId: "34 567 890 123",
    socialSecurityNumber: "78 081195 W 012",
    taxClass: "2" as const,
    religiousAffiliation: "none" as const,
    healthInsurance: "Barmer",
    iban: "DE12 5001 0517 1234 5678 90",
    bic: "INGDDEFFXXX",
    grossSalaryCents: 420000,
  },
  {
    tenantId: effectiveTenantId,
    firstName: "Stefan",
    lastName: "Becker",
    dateOfBirth: "1978-04-30",
    gender: "male",
    phone: "+49 201 4567890",
    email: "stefan.becker@pflege-demo.de",
    street: "Kirchplatz",
    houseNumber: "3",
    postalCode: "40213",
    city: "Düsseldorf",
    qualifications: ["PFK"],
    employmentType: "vollzeit" as const,
    weeklyHours: 40,
    startDate: "2015-03-15",
    salutation: "herr" as const,
    mobilePhone: "+49 151 45678901",
    emergencyContact: {
      name: "Anna Becker",
      relationship: "Ehefrau",
      phone: "+49 201 6543210",
    },
    taxId: "45 678 901 234",
    socialSecurityNumber: "30 300478 B 025",
    taxClass: "4" as const,
    religiousAffiliation: "roman_catholic" as const,
    healthInsurance: "AOK Rheinland",
    iban: "DE98 3706 0193 1234 5678 90",
    bic: "GENODED1XXX",
    grossSalaryCents: 450000,
  },
  {
    tenantId: effectiveTenantId,
    firstName: "Lisa",
    lastName: "Hoffmann",
    dateOfBirth: "1998-02-14",
    gender: "female",
    phone: "+49 201 5678901",
    email: "lisa.hoffmann@pflege-demo.de",
    street: "Lindenallee",
    houseNumber: "27",
    postalCode: "40214",
    city: "Düsseldorf",
    qualifications: ["AUS"],
    employmentType: "vollzeit" as const,
    weeklyHours: 40,
    startDate: "2024-08-01",
    endDate: "2026-07-31",
    salutation: "frau" as const,
    mobilePhone: "+49 151 56789012",
    emergencyContact: {
      name: "Petra Hoffmann",
      relationship: "Mutter",
      phone: "+49 201 5432109",
    },
    taxId: "56 789 012 345",
    socialSecurityNumber: "14 140298 H 089",
    taxClass: "1" as const,
    religiousAffiliation: "none" as const,
    healthInsurance: "AOK Rheinland",
    iban: "DE45 3704 0044 9876 5432 10",
    bic: "COBADEFFXXX",
    grossSalaryCents: 120000,
  },
];

const staffEmails = demoStaff.map((s) => s.email!);
const existingStaffRows = await db
  .select({ id: schema.staff.id, email: schema.staff.email })
  .from(schema.staff)
  .where(
    and(
      eq(schema.staff.tenantId, effectiveTenantId),
      staffEmails.length > 0 ? inArray(schema.staff.email, staffEmails) : undefined!
    )
  );
const existingStaffEmails = new Set(existingStaffRows.map((r) => r.email));

for (const staffData of demoStaff) {
  if (existingStaffEmails.has(staffData.email!)) {
    console.log(
      `ℹ️  Demo staff already exists: ${staffData.firstName} ${staffData.lastName} (${staffData.email})`
    );
  } else {
    await db.insert(schema.staff).values(staffData as any);
    console.log(
      `✅ Demo staff created: ${staffData.firstName} ${staffData.lastName} (${staffData.email})`
    );
  }
}

// Demo Klienten (patients) + SIS-Assessments — needed for Leistungsplanung testing
console.log("🏥 Seeding demo Klienten + SIS-Assessments...");

const [aokKasse] = await db
  .select({ id: schema.kostentraeger.id })
  .from(schema.kostentraeger)
  .where(
    and(
      eq(schema.kostentraeger.tenantId, effectiveTenantId),
      eq(schema.kostentraeger.type, "pflegekasse")
    )
  )
  .limit(1);

const [sisCreatorStaff] = await db
  .select({ id: schema.staff.id })
  .from(schema.staff)
  .where(
    and(
      eq(schema.staff.tenantId, effectiveTenantId),
      eq(schema.staff.email, "maria.schmidt@pflege-demo.de")
    )
  )
  .limit(1);

if (!aokKasse || !sisCreatorStaff) {
  console.log("⚠️  Kein Kostenträger oder Staff gefunden — Klienten-Seed übersprungen");
} else {
  const demoKlienten = [
    {
      firstName: "Hildegard",
      lastName: "Bauer",
      dateOfBirth: "1945-03-12",
      gender: "female",
      pflegeGrad: "pg3",
      street: "Lindenstraße",
      houseNumber: "8",
      postalCode: "40210",
      city: "Düsseldorf",
      versichertenNummer: "A123456789",
      mainProblem: "Eingeschränkte Mobilität und Selbstversorgung nach Schlaganfall",
    },
    {
      firstName: "Wilhelm",
      lastName: "Schulze",
      dateOfBirth: "1938-07-25",
      gender: "male",
      pflegeGrad: "pg4",
      street: "Gartenweg",
      houseNumber: "3",
      postalCode: "40212",
      city: "Düsseldorf",
      versichertenNummer: "B234567890",
      mainProblem: "Demenz mit Verhaltensauffälligkeiten, hoher Unterstützungsbedarf",
    },
    {
      firstName: "Gertrud",
      lastName: "Meier",
      dateOfBirth: "1950-11-30",
      gender: "female",
      pflegeGrad: "pg2",
      street: "Rosenstraße",
      houseNumber: "17",
      postalCode: "40215",
      city: "Düsseldorf",
      versichertenNummer: "C345678901",
      mainProblem: "Eingeschränkte Selbstversorgung nach Hüftprothesen-OP",
    },
    {
      firstName: "Heinrich",
      lastName: "Braun",
      dateOfBirth: "1943-05-18",
      gender: "male",
      pflegeGrad: "pg3",
      street: "Kirchgasse",
      houseNumber: "22",
      postalCode: "40217",
      city: "Düsseldorf",
      versichertenNummer: "D456789012",
      mainProblem: "Chronische Herzinsuffizienz mit erhöhtem Sturzrisiko",
    },
    {
      firstName: "Elisabeth",
      lastName: "Fischer",
      dateOfBirth: "1947-09-04",
      gender: "female",
      pflegeGrad: "pg2",
      street: "Bergstraße",
      houseNumber: "5",
      postalCode: "40219",
      city: "Düsseldorf",
      versichertenNummer: "E567890123",
      mainProblem: "Diabetes mellitus Typ 2 mit Wundversorgungsbedarf (SGB V)",
    },
  ];

  for (const k of demoKlienten) {
    const existing = await db
      .select({ id: schema.patients.id })
      .from(schema.patients)
      .where(
        and(
          eq(schema.patients.tenantId, effectiveTenantId),
          eq(schema.patients.firstName, k.firstName),
          eq(schema.patients.lastName, k.lastName)
        )
      )
      .limit(1);

    let patientId: string;
    if (existing.length === 0) {
      const [inserted] = await db
        .insert(schema.patients)
        .values({
          tenantId: effectiveTenantId,
          firstName: k.firstName,
          lastName: k.lastName,
          dateOfBirth: k.dateOfBirth,
          gender: k.gender,
          pflegeGrad: k.pflegeGrad as any,
          kostentraegerId: aokKasse.id,
          versichertenNummer: k.versichertenNummer,
          street: k.street,
          houseNumber: k.houseNumber,
          postalCode: k.postalCode,
          city: k.city,
          status: "active",
          sprachPraeferenz: "de",
        } as any)
        .returning({ id: schema.patients.id });
      patientId = inserted!.id;
      console.log(`✅ Demo Klient erstellt: ${k.firstName} ${k.lastName}`);
    } else {
      patientId = existing[0]!.id;
      console.log(`ℹ️  Demo Klient bereits vorhanden: ${k.firstName} ${k.lastName}`);
    }

    const existingSis = await db
      .select({ id: schema.sisAssessments.id })
      .from(schema.sisAssessments)
      .where(
        and(
          eq(schema.sisAssessments.patientId, patientId),
          eq(schema.sisAssessments.tenantId, effectiveTenantId)
        )
      )
      .limit(1);

    if (existingSis.length === 0) {
      await db.insert(schema.sisAssessments).values({
        tenantId: effectiveTenantId,
        patientId,
        assessmentDate: "2026-01-15",
        thematicField1: {
          title: "Kognition und Kommunikation",
          level: 2,
          notes:
            "Leichte Einschränkungen in der verbalen Kommunikation, einfache Anweisungen verständlich",
        },
        thematicField2: {
          title: "Mobilität und Beweglichkeit",
          level: 3,
          notes: "Eingeschränkte Gehfähigkeit, Gehhilfe erforderlich, erhöhtes Sturzrisiko",
        },
        thematicField3: {
          title: "Verhaltensweisen und psychische Problemlagen",
          level: 1,
          notes: "Keine wesentlichen Verhaltensauffälligkeiten, gelegentliche Unruhe am Abend",
        },
        thematicField4: {
          title: "Selbstversorgung",
          level: 3,
          notes: "Deutliche Einschränkungen bei Körperpflege, An-/Auskleiden und Nahrungsaufnahme",
        },
        thematicField5: {
          title: "Krankheits- und Therapiebewältigung",
          level: 2,
          notes: "Unterstützung bei Medikamentengabe erforderlich, eingeschränkte Therapietreue",
        },
        thematicField6: {
          title: "Gestaltung des Alltagslebens und sozialer Kontakte",
          level: 1,
          notes:
            "Familiäres Umfeld vorhanden, regelmäßige Besuche, Tagesstruktur weitgehend erhalten",
        },
        individualRisk: {
          sturzrisiko: true,
          dekubitusrisiko: false,
          mangelernaehrung: false,
          schmerz: "mittel",
        },
        mainProblem: k.mainProblem,
        createdBy: sisCreatorStaff.id,
      } as any);
      console.log(`✅ SIS-Assessment erstellt für: ${k.firstName} ${k.lastName}`);
    } else {
      console.log(`ℹ️  SIS-Assessment bereits vorhanden für: ${k.firstName} ${k.lastName}`);
    }
  }
}

// Demo vehicle logbook + driver assignments seeding
console.log("🚗 Seeding demo vehicle logbook and driver assignments...");

// Resolve seeded vehicle IDs by license plate
const [vwCaddy] = await db
  .select({ id: schema.vehicles.id })
  .from(schema.vehicles)
  .where(
    and(
      eq(schema.vehicles.tenantId, effectiveTenantId),
      eq(schema.vehicles.licensePlate, "NRW-A123")
    )
  )
  .limit(1);

const [mercedesVito] = await db
  .select({ id: schema.vehicles.id })
  .from(schema.vehicles)
  .where(
    and(
      eq(schema.vehicles.tenantId, effectiveTenantId),
      eq(schema.vehicles.licensePlate, "NRW-B456")
    )
  )
  .limit(1);

// Resolve seeded user IDs by email (pflege@aivio.test for Maria Schmidt, gf@aivio.test for Andreas Müller)
const [pflegeUser] = await db
  .select({ id: schema.users.id })
  .from(schema.users)
  .where(
    and(eq(schema.users.tenantId, effectiveTenantId), eq(schema.users.email, "pflege@aivio.test"))
  )
  .limit(1);

const [gfUser] = await db
  .select({ id: schema.users.id })
  .from(schema.users)
  .where(and(eq(schema.users.tenantId, effectiveTenantId), eq(schema.users.email, "gf@aivio.test")))
  .limit(1);

if (vwCaddy && pflegeUser) {
  // Driver assignment: Maria Schmidt (pflegeUser) → VW Caddy
  const existingAssignment = await db
    .select({ id: schema.vehicleDriverAssignments.id })
    .from(schema.vehicleDriverAssignments)
    .where(
      and(
        eq(schema.vehicleDriverAssignments.vehicleId, vwCaddy.id),
        eq(schema.vehicleDriverAssignments.userId, pflegeUser.id)
      )
    )
    .limit(1);

  if (existingAssignment.length === 0) {
    await db.insert(schema.vehicleDriverAssignments).values({
      tenantId: effectiveTenantId,
      vehicleId: vwCaddy.id,
      userId: pflegeUser.id,
      status: "active",
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: null,
    });
    console.log("✅ Demo driver assignment: Maria Schmidt → VW Caddy");
  }

  // Logbook entries for VW Caddy
  const existingLogbook = await db
    .select({ id: schema.vehicleLogbook.id })
    .from(schema.vehicleLogbook)
    .where(
      and(
        eq(schema.vehicleLogbook.vehicleId, vwCaddy.id),
        eq(schema.vehicleLogbook.tenantId, effectiveTenantId)
      )
    )
    .limit(1);

  if (existingLogbook.length === 0) {
    await db.insert(schema.vehicleLogbook).values([
      {
        tenantId: effectiveTenantId,
        vehicleId: vwCaddy.id,
        userId: pflegeUser.id,
        reason: "tour",
        status: "completed",
        startedAt: new Date("2026-05-15T08:00:00Z"),
        endedAt: new Date("2026-05-15T17:00:00Z"),
        startMileage: 12400,
        endMileage: 12570,
        notes: "Morgenrunde Düsseldorf-Nord",
      },
      {
        tenantId: effectiveTenantId,
        vehicleId: vwCaddy.id,
        userId: pflegeUser.id,
        reason: "tour",
        status: "completed",
        startedAt: new Date("2026-05-16T08:15:00Z"),
        endedAt: new Date("2026-05-16T16:45:00Z"),
        startMileage: 12570,
        endMileage: 12720,
        notes: null,
      },
      {
        tenantId: effectiveTenantId,
        vehicleId: vwCaddy.id,
        userId: pflegeUser.id,
        reason: "maintenance",
        status: "completed",
        startedAt: new Date("2026-05-18T09:00:00Z"),
        endedAt: new Date("2026-05-18T11:00:00Z"),
        startMileage: 12720,
        endMileage: 12730,
        notes: "Ölwechsel Werkstatt",
      },
    ]);
    console.log("✅ Demo logbook entries for VW Caddy");
  }
}

if (mercedesVito && gfUser) {
  // Driver assignment: Andreas Müller (gfUser) → Mercedes Vito
  const existingAssignment2 = await db
    .select({ id: schema.vehicleDriverAssignments.id })
    .from(schema.vehicleDriverAssignments)
    .where(
      and(
        eq(schema.vehicleDriverAssignments.vehicleId, mercedesVito.id),
        eq(schema.vehicleDriverAssignments.userId, gfUser.id)
      )
    )
    .limit(1);

  if (existingAssignment2.length === 0) {
    await db.insert(schema.vehicleDriverAssignments).values({
      tenantId: effectiveTenantId,
      vehicleId: mercedesVito.id,
      userId: gfUser.id,
      status: "active",
      validFrom: new Date("2026-02-01T00:00:00Z"),
      validTo: null,
    });
    console.log("✅ Demo driver assignment: Andreas Müller → Mercedes Vito");
  }

  const existingLogbook2 = await db
    .select({ id: schema.vehicleLogbook.id })
    .from(schema.vehicleLogbook)
    .where(
      and(
        eq(schema.vehicleLogbook.vehicleId, mercedesVito.id),
        eq(schema.vehicleLogbook.tenantId, effectiveTenantId)
      )
    )
    .limit(1);

  if (existingLogbook2.length === 0) {
    await db.insert(schema.vehicleLogbook).values([
      {
        tenantId: effectiveTenantId,
        vehicleId: mercedesVito.id,
        userId: gfUser.id,
        reason: "tour",
        status: "completed",
        startedAt: new Date("2026-05-19T07:30:00Z"),
        endedAt: new Date("2026-05-19T16:30:00Z"),
        startMileage: 8100,
        endMileage: 8245,
        notes: "Tagesroute Düsseldorf-Süd",
      },
      {
        tenantId: effectiveTenantId,
        vehicleId: mercedesVito.id,
        userId: gfUser.id,
        reason: "tour",
        status: "active",
        startedAt: new Date("2026-05-21T08:00:00Z"),
        endedAt: null,
        startMileage: 8245,
        endMileage: null,
        notes: null,
      },
    ]);
    console.log("✅ Demo logbook entries for Mercedes Vito");
  }
}

console.log("✅ Vehicle logbook and driver assignments seeded.");

// Doctors directory seeded via seedDoctorsDirectory() call above — see packages/db/src/seeds/doctorsDirectory.ts

// Seed Dienstplanung demo data — use effectiveTenantId so shifts land in the same tenant as the board user
console.log("\n🌱 Seeding Dienstplanung demo data...");
try {
  await seedDienstplanungDemo(effectiveTenantId);
} catch (err) {
  console.error("⚠️  Dienstplanung demo seed failed (non-blocking):", err);
}

// Close seed's own pool and any shared pools opened by imported modules (dienstplanung-demo, doctorsDirectory).
// Without this, open idle connections keep the event loop alive for ~4 min, causing OOM risk while the
// API server is also running inside the same pod cgroup. GRAAAAAA-13830.
await endAllPools();
await client.end();
