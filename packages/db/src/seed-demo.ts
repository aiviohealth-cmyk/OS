import { scryptSync, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import { eq, and } from "drizzle-orm";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "sonnenschein-demo-001";
const DEMO_EMAIL = "board@aivio.test";
const DEMO_PASSWORD = "AivioDemo2026!";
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
    firstName: "Demo",
    lastName: "Board",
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
  .set({ name: "Pflegedienst Sonnenschein GmbH", bundesland: "NRW", ikNummer: "260123456" })
  .where(eq(schema.tenants.id, effectiveTenantId));
console.log(`✅ Tenant name ensured: Pflegedienst Sonnenschein GmbH (${effectiveTenantId})`);

console.log(`🔑 Seeding demo employees into tenant: ${effectiveTenantId}`);

// Demo-Mitarbeiter mit Rollen (GF, PDL, Pflegekraft)
const demoEmployees = [
  {
    tenantId: effectiveTenantId,
    email: "gf@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Geschäfts",
    lastName: "Führung",
    role: "admin" as const,
    active: true,
  },
  {
    tenantId: effectiveTenantId,
    email: "pdl@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Pflege",
    lastName: "Dienstleitung",
    role: "coordinator" as const,
    active: true,
  },
  {
    tenantId: effectiveTenantId,
    email: "pflege@aivio.test",
    passwordHash: hashPassword("AivioDemo2026!"),
    firstName: "Pflege",
    lastName: "Kraft",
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
    type: "roller",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Fahrrad",
    licensePlate: "NRW-F012",
    type: "other",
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

await client.end();
