import { randomBytes, scryptSync } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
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
async function connectWithRetry(maxRetries: number = 30, delayMs: number = 2000): Promise<void> {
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
    bundesland: "NRW",
    lkNumber: "01a",
    name: "Grundpflege - Teilleistung - Körperpflege",
    sgbType: "XI" as const,
    basePriceCents: 2845,
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "01b",
    name: "Grundpflege - Teilleistung - Kontinenzförderung",
    sgbType: "XI" as const,
    basePriceCents: 1490,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "02",
    name: "Grundpflege - Vollleistung",
    sgbType: "XI" as const,
    basePriceCents: 4840,
    timeMinutes: 45,
  },
  {
    bundesland: "NRW",
    lkNumber: "03a",
    name: "Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel",
    sgbType: "XI" as const,
    basePriceCents: 2345,
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "03b",
    name: "Behandlungspflege - Kompressionstherapie, Wundbehandlung",
    sgbType: "XI" as const,
    basePriceCents: 2890,
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "03c",
    name: "Behandlungspflege - Katheteraustausch, Stomaversorgung",
    sgbType: "XI" as const,
    basePriceCents: 3450,
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "04a",
    name: "Hauswirtschaftliche Versorgung - Reinigung Wohnung",
    sgbType: "XI" as const,
    basePriceCents: 1995,
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "04b",
    name: "Hauswirtschaftliche Versorgung - Wäscheversorgung",
    sgbType: "XI" as const,
    basePriceCents: 1345,
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "04c",
    name: "Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln",
    sgbType: "XI" as const,
    basePriceCents: 1595,
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "04d",
    name: "Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten",
    sgbType: "XI" as const,
    basePriceCents: 1795,
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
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

// Idempotent tenant upsert
await db
  .insert(schema.tenants)
  .values({
    id: TENANT_ID,
    name: "Pflegedienst Sonnenschein GmbH",
    slug: "sonnenschein-pflegedienst",
    bundesland: "NRW",
    ikNummer: "260123456",
  })
  .onConflictDoUpdate({
    target: schema.tenants.id,
    set: {
      name: "Pflegedienst Sonnenschein GmbH",
      bundesland: "NRW",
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
    bundesland: "NRW",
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
for (const vehicle of demoVehicles) {
  const existingVehicle = await db
    .select({ id: schema.vehicles.id })
    .from(schema.vehicles)
    .where(
      and(
        eq(schema.vehicles.tenantId, vehicle.tenantId),
        eq(schema.vehicles.licensePlate, vehicle.licensePlate!)
      )
    )
    .limit(1);

  if (existingVehicle.length === 0) {
    await db.insert(schema.vehicles).values(vehicle);
    console.log(`✅ Demo vehicle created: ${vehicle.name} (${vehicle.licensePlate})`);
  } else {
    console.log(`ℹ️  Demo vehicle already exists: ${vehicle.name} (${vehicle.licensePlate})`);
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
seedDoctorsDirectory();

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

for (const st of demoSubTenants) {
  const existingSt = await db
    .select({ id: schema.subTenants.id })
    .from(schema.subTenants)
    .where(
      and(eq(schema.subTenants.tenantId, effectiveTenantId), eq(schema.subTenants.name, st.name))
    )
    .limit(1);

  if (existingSt.length === 0) {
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
      .where(eq(schema.subTenants.id, existingSt[0]!.id));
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
    qualifications: ["Pflegefachkraft", "HK"],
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
    qualifications: ["Pflegehilfskraft"],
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
    qualifications: ["Pflegefachkraft", "Praxiseinleiterin"],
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
    qualifications: ["Pflegefachkraft", "Wundmanager"],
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
    qualifications: ["Auszubildende"],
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

for (const staffData of demoStaff) {
  const existingStaff = await db
    .select({ id: schema.staff.id })
    .from(schema.staff)
    .where(
      and(eq(schema.staff.tenantId, staffData.tenantId), eq(schema.staff.email, staffData.email!))
    )
    .limit(1);

  if (existingStaff.length === 0) {
    await db.insert(schema.staff).values(staffData as any);
    console.log(
      `✅ Demo staff created: ${staffData.firstName} ${staffData.lastName} (${staffData.email})`
    );
  } else {
    console.log(
      `ℹ️  Demo staff already exists: ${staffData.firstName} ${staffData.lastName} (${staffData.email})`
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

// Doctors directory seeding (idempotent) — 25+ records for demo/testing
console.log("👨‍⚕️ Seeding doctors_directory...");
const existingDoctors = await db
  .select({ id: schema.doctorsDirectory.id })
  .from(schema.doctorsDirectory)
  .limit(1);

if (existingDoctors.length === 0) {
  const doctorsData: (typeof schema.doctorsDirectory.$inferInsert)[] = [
    {
      lanr: "123456789",
      bsnr: "987654321",
      vorname: "Michael",
      nachname: "Schmidt",
      fachgebiet: "Allgemeinmedizin",
      praxisName: "Gemeinschaftspraxis am Markt",
      street: "Marktstraße 15",
      postalCode: "40210",
      city: "Düsseldorf",
      phone: "+49 211 1234567",
      bundesland: "NRW",
    },
    {
      lanr: "234567890",
      bsnr: "876543210",
      vorname: "Anna",
      nachname: "Müller",
      fachgebiet: "Pädiatrie",
      praxisName: "Kinderarztpraxis Müller",
      street: "Berliner Allee 42",
      postalCode: "40212",
      city: "Düsseldorf",
      phone: "+49 211 2345678",
      bundesland: "NRW",
    },
    {
      lanr: "345678901",
      bsnr: "765432109",
      vorname: "Thomas",
      nachname: "Weber",
      fachgebiet: "Orthopädie",
      praxisName: "Orthopädie am Rhein",
      street: "Königsallee 88",
      postalCode: "40215",
      city: "Düsseldorf",
      phone: "+49 211 3456789",
      bundesland: "NRW",
    },
    {
      lanr: "456789012",
      bsnr: "654321098",
      vorname: "Sabine",
      nachname: "Wagner",
      fachgebiet: "Gynäkologie",
      praxisName: "Frauenarztpraxis Wagner",
      street: "Schadowstraße 23",
      postalCode: "40211",
      city: "Düsseldorf",
      phone: "+49 211 4567890",
      bundesland: "NRW",
    },
    {
      lanr: "567890123",
      bsnr: "543210987",
      vorname: "Peter",
      nachname: "Becker",
      fachgebiet: "Kardiologie",
      praxisName: "Herzzentrum Düsseldorf",
      street: "Moorenstraße 5",
      postalCode: "40225",
      city: "Düsseldorf",
      phone: "+49 211 5678901",
      bundesland: "NRW",
    },
    {
      lanr: "678901234",
      bsnr: "432109876",
      vorname: "Claudia",
      nachname: "Hoffmann",
      fachgebiet: "Dermatologie",
      praxisName: "Hautarztpraxis Hoffmann",
      street: "Friedrichstraße 67",
      postalCode: "40217",
      city: "Düsseldorf",
      phone: "+49 211 6789012",
      bundesland: "NRW",
    },
    {
      lanr: "789012345",
      bsnr: "321098765",
      vorname: "Martin",
      nachname: "Schulz",
      fachgebiet: "HNO",
      praxisName: "HNO-Praxis Schulz",
      street: "Oststraße 34",
      postalCode: "40211",
      city: "Düsseldorf",
      phone: "+49 211 7890123",
      bundesland: "NRW",
    },
    {
      lanr: "890123456",
      bsnr: "210987654",
      vorname: "Julia",
      nachname: "Fischer",
      fachgebiet: "Neurologie",
      praxisName: "Neurologie Fischer",
      street: "Graf-Adolf-Straße 12",
      postalCode: "40210",
      city: "Düsseldorf",
      phone: "+49 211 8901234",
      bundesland: "NRW",
    },
    {
      lanr: "901234567",
      bsnr: "109876543",
      vorname: "Andreas",
      nachname: "Klein",
      fachgebiet: "Psychiatrie",
      praxisName: "Psychiatrische Praxis Klein",
      street: "Bastionstraße 8",
      postalCode: "40213",
      city: "Düsseldorf",
      phone: "+49 211 9012345",
      bundesland: "NRW",
    },
    {
      lanr: "112233445",
      bsnr: "098765432",
      vorname: "Stefanie",
      nachname: "Richter",
      fachgebiet: "Allgemeinmedizin",
      praxisName: "Hausarztpraxis Richter",
      street: "Ackerstraße 56",
      postalCode: "40233",
      city: "Düsseldorf",
      phone: "+49 211 0123456",
      bundesland: "NRW",
    },
    {
      lanr: "223344556",
      bsnr: "887766554",
      vorname: "Markus",
      nachname: "Zimmermann",
      fachgebiet: "Urologie",
      praxisName: "Urologie Zimmermann",
      street: "Erkrather Straße 102",
      postalCode: "40233",
      city: "Düsseldorf",
      phone: "+49 211 1122334",
      bundesland: "NRW",
    },
    {
      lanr: "334455667",
      bsnr: "776655443",
      vorname: "Nicole",
      nachname: "Braun",
      fachgebiet: "Augenheilkunde",
      praxisName: "Augenarztpraxis Braun",
      street: "Volmerswerter Straße 23",
      postalCode: "40219",
      city: "Düsseldorf",
      phone: "+49 211 2233445",
      bundesland: "NRW",
    },
    {
      lanr: "445556677",
      bsnr: "665544332",
      vorname: "Frank",
      nachname: "Krüger",
      fachgebiet: "Chirurgie",
      praxisName: "Chirurgie Krüger",
      street: "Münsterstraße 78",
      postalCode: "40476",
      city: "Düsseldorf",
      phone: "+49 211 3344556",
      bundesland: "NRW",
    },
    {
      lanr: "556667788",
      bsnr: "554433221",
      vorname: "Kerstin",
      nachname: "Lehmann",
      fachgebiet: "Gastroenterologie",
      praxisName: "Magen-Darm-Praxis Lehmann",
      street: "Luegallee 45",
      postalCode: "40545",
      city: "Düsseldorf",
      phone: "+49 211 4455667",
      bundesland: "NRW",
    },
    {
      lanr: "667778899",
      bsnr: "443322110",
      vorname: "Ralf",
      nachname: "Scholz",
      fachgebiet: "Radiologie",
      praxisName: "Radiologie Scholz",
      street: "Theodor-Heuss-Allee 33",
      postalCode: "40472",
      city: "Düsseldorf",
      phone: "+49 211 5566778",
      bundesland: "NRW",
    },
    {
      lanr: "778889900",
      bsnr: "332211009",
      vorname: "Monika",
      nachname: "Hartmann",
      fachgebiet: "Endokrinologie",
      praxisName: "Endokrinologie Hartmann",
      street: "Kaiserswerther Straße 112",
      postalCode: "40474",
      city: "Düsseldorf",
      phone: "+49 211 6677889",
      bundesland: "NRW",
    },
    {
      lanr: "889990011",
      bsnr: "221100998",
      vorname: "Dirk",
      nachname: "Werner",
      fachgebiet: "Sportmedizin",
      praxisName: "Sportmedizin Werner",
      street: "Am Hülserhof 18",
      postalCode: "40472",
      city: "Düsseldorf",
      phone: "+49 211 7788990",
      bundesland: "NRW",
    },
    {
      lanr: "990001122",
      bsnr: "110099887",
      vorname: "Birgit",
      nachname: "Koch",
      fachgebiet: "Pneumologie",
      praxisName: "Lungenfacharzt Koch",
      street: "Roßstraße 1",
      postalCode: "40476",
      city: "Düsseldorf",
      phone: "+49 211 8899001",
      bundesland: "NRW",
    },
    {
      lanr: "101112131",
      bsnr: "009988776",
      vorname: "Holger",
      nachname: "Vogel",
      fachgebiet: "Allgemeinmedizin",
      praxisName: "Praxis Vogel",
      street: "Hansaallee 67",
      postalCode: "40549",
      city: "Düsseldorf",
      phone: "+49 211 9900112",
      bundesland: "NRW",
    },
    {
      lanr: "202122232",
      bsnr: "998877665",
      vorname: "Silvia",
      nachname: "Bergmann",
      fachgebiet: "Diabetologie",
      praxisName: "Diabetes-Zentrum Bergmann",
      street: "Rather Straße 34",
      postalCode: "40476",
      city: "Düsseldorf",
      phone: "+49 211 0011223",
      bundesland: "NRW",
    },
    {
      lanr: "303132333",
      bsnr: "887766554",
      vorname: "Jürgen",
      nachname: "Fuchs",
      fachgebiet: "Nuklearmedizin",
      praxisName: "Nuklearmedizin Fuchs",
      street: "Universitätsstraße 1",
      postalCode: "40225",
      city: "Düsseldorf",
      phone: "+49 211 1122335",
      bundesland: "NRW",
    },
    {
      lanr: "404142434",
      bsnr: "776655443",
      vorname: "Petra",
      nachname: "Groß",
      fachgebiet: "Mikrobiologie",
      praxisName: "Labor Groß",
      street: "Moorenstraße 12",
      postalCode: "40225",
      city: "Düsseldorf",
      phone: "+49 211 2233446",
      bundesland: "NRW",
    },
    {
      lanr: "505152535",
      bsnr: "665544332",
      vorname: "Wolfgang",
      nachname: "Jung",
      fachgebiet: "Onkologie",
      praxisName: "Onkologie Jung",
      street: "Südring 15",
      postalCode: "40225",
      city: "Düsseldorf",
      phone: "+49 211 3344557",
      bundesland: "NRW",
    },
    {
      lanr: "606162636",
      bsnr: "554433221",
      vorname: "Angelika",
      nachname: "Lange",
      fachgebiet: "Rheumatologie",
      praxisName: "Rheumatologie Lange",
      street: "Klever Straße 89",
      postalCode: "40477",
      city: "Düsseldorf",
      phone: "+49 211 4455668",
      bundesland: "NRW",
    },
    {
      lanr: "707172737",
      bsnr: "443322110",
      vorname: "Bernd",
      nachname: "Schmitt",
      fachgebiet: "Notfallmedizin",
      praxisName: "Notfallpraxis Schmitt",
      street: "Brehmstraße 5",
      postalCode: "40477",
      city: "Düsseldorf",
      phone: "+49 211 5566779",
      bundesland: "NRW",
    },
  ];
  await db.insert(schema.doctorsDirectory).values(doctorsData);
  console.log(`✅ doctors_directory seeded with ${doctorsData.length} records`);
} else {
  console.log("doctors_directory already seeded, skipping");
}

// Seed Dienstplanung demo data — use effectiveTenantId so shifts land in the same tenant as the board user
console.log("\n🌱 Seeding Dienstplanung demo data...");
try {
  await seedDienstplanungDemo(effectiveTenantId);
} catch (err) {
  console.error("⚠️  Dienstplanung demo seed failed (non-blocking):", err);
}

await client.end();
