import { scryptSync, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import { eq, count } from "drizzle-orm";
import { leistungskomplexe } from "./schema/leistungskomplexe.js";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "test-tenant-001";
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
    slug: "test-pflegedienst",
    bundesland: "NRW",
    ikNummer: "260123456",
  })
  .onConflictDoUpdate({
    target: schema.tenants.id,
    set: {
      name: "Pflegedienst Sonnenschein GmbH",
      bundesland: "NRW",
      ikNummer: "260123456",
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
    firstName: "Demo",
    lastName: "Board",
    role: "admin",
    active: true,
  });
  console.log(`✅ Board demo user created: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} else {
  console.log(`ℹ️  Board demo user already exists: ${DEMO_EMAIL}`);
}

// Ensure CEO user is associated with the tenant (for staging)
const CEO_EMAIL = "ceo@aivio.health";
const ceoUser = await db
  .select({ id: schema.users.id, tenantId: schema.users.tenantId })
  .from(schema.users)
  .where(eq(schema.users.email, CEO_EMAIL))
  .limit(1);

if (ceoUser.length > 0) {
  const firstCeoUser = ceoUser[0];
  if (firstCeoUser && firstCeoUser.tenantId !== TENANT_ID) {
    await db
      .update(schema.users)
      .set({ tenantId: TENANT_ID })
      .where(eq(schema.users.email, CEO_EMAIL));
    console.log(`✅ CEO user ${CEO_EMAIL} associated with tenant ${TENANT_ID}`);
  } else {
    console.log(`ℹ️  CEO user already associated with tenant ${TENANT_ID}`);
  }
}

// Tenant config with aktivierteLkIds (idempotent)
await db
  .insert(schema.tenantConfig)
  .values({
    tenantId: TENANT_ID,
    strasseHausnummer: "Musterstraße 42",
    plzOrt: "50667 Köln",
    telefon: "+49 221 1234567",
    email: "info@pflegedienst-sonnenschein.de",
    datenschutzbeauftragterName: "Maria Muster",
    datenschutzbeauftragterEmail: "datenschutz@pflegedienst-sonnenschein.de",
    selfServiceEnabled: true,
    availabilityFeatureEnabled: true,
    aktivierteLkIds: [
      "01a",
      "01b",
      "02",
      "03a",
      "03b",
      "03c",
      "04a",
      "04b",
      "04c",
      "04d",
      "05a",
      "V01",
      "V02",
      "V03",
      "V04",
      "V05",
    ],
  })
  .onConflictDoUpdate({
    target: schema.tenantConfig.tenantId,
    set: {
      strasseHausnummer: "Musterstraße 42",
      plzOrt: "50667 Köln",
      telefon: "+49 221 1234567",
      email: "info@pflegedienst-sonnenschein.de",
      datenschutzbeauftragterName: "Maria Muster",
      datenschutzbeauftragterEmail: "datenschutz@pflegedienst-sonnenschein.de",
      selfServiceEnabled: true,
      availabilityFeatureEnabled: true,
      aktivierteLkIds: [
        "01a",
        "01b",
        "02",
        "03a",
        "03b",
        "03c",
        "04a",
        "04b",
        "04c",
        "04d",
        "05a",
        "V01",
        "V02",
        "V03",
        "V04",
        "V05",
      ],
      updatedAt: new Date(),
    },
  });

console.log("✅ Tenant config with aktivierteLkIds created/updated");

// 3. Seed NRW Leistungskomplexe (for leistungskomplexe catalog)
const existingLkCount = await db
  .select({ count: count() })
  .from(leistungskomplexe)
  .where(eq(leistungskomplexe.bundesland, "NRW"));

if (existingLkCount[0]?.count === 0 || !existingLkCount[0]) {
  // Add SGB V entries for NRW (treatment nursing - Behandlungspflege)
  const nrwSgbVLeistungen = [
    {
      bundesland: "NRW",
      lkNumber: "V01",
      name: "SGB V: Injektionen subkutan/intramuskulär",
      description: "Verabreichung von Injektionen",
      sgbType: "V" as const,
      basePriceCents: 890,
      timeMinutes: 10,
      validFrom: "2026-01-01",
    },
    {
      bundesland: "NRW",
      lkNumber: "V02",
      name: "SGB V: Verbandwechsel klein",
      description: "Kleiner Verbandwechsel bis 10cm Wundfläche",
      sgbType: "V" as const,
      basePriceCents: 1290,
      timeMinutes: 15,
      validFrom: "2026-01-01",
    },
    {
      bundesland: "NRW",
      lkNumber: "V03",
      name: "SGB V: Verbandwechsel groß",
      description: "Großer Verbandwechsel ab 10cm Wundfläche",
      sgbType: "V" as const,
      basePriceCents: 2190,
      timeMinutes: 25,
      validFrom: "2026-01-01",
    },
    {
      bundesland: "NRW",
      lkNumber: "V04",
      name: "SGB V: Blutentnahme",
      description: "Venöse Blutentnahme für Laboruntersuchungen",
      sgbType: "V" as const,
      basePriceCents: 790,
      timeMinutes: 8,
      validFrom: "2026-01-01",
    },
    {
      bundesland: "NRW",
      lkNumber: "V05",
      name: "SGB V: Katheteraustausch",
      description: "Austausch eines transurethralen Katheters",
      sgbType: "V" as const,
      basePriceCents: 3490,
      timeMinutes: 30,
      validFrom: "2026-01-01",
    },
  ];

  // Convert NRW SGB XI Leistungen
  const nrwSgbXILeistungen = NRW_LK_DATA.map((lk) => ({
    bundesland: lk.bundesland,
    lkNumber: lk.lkNumber,
    name: lk.name,
    description: null,
    sgbType: lk.sgbType as "XI" | "V",
    basePriceCents: lk.basePriceCents,
    timeMinutes: lk.timeMinutes,
    validFrom: "2026-01-01",
  }));

  await db.insert(leistungskomplexe).values([...nrwSgbXILeistungen, ...nrwSgbVLeistungen]);

  console.log(
    `✅ Leistungskomplexe seeded: ${nrwSgbXILeistungen.length} SGB XI + ${nrwSgbVLeistungen.length} SGB V`
  );
} else {
  console.log("✅ Leistungskomplexe already exist");
}

// 4. Fuhrparkverwaltung - Demo vehicles
const demoVehicles: schema.NewVehicle[] = [
  {
    tenantId: TENANT_ID,
    name: "VW Caddy",
    licensePlate: "NRW-A123",
    type: "transporter",
    capacityPersons: 2,
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Mercedes Vito",
    licensePlate: "NRW-B456",
    type: "transporter",
    capacityPersons: 3,
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Roller",
    licensePlate: "NRW-R789",
    type: "roller",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Kleinbus",
    licensePlate: "NRW-K012",
    type: "kleinbus",
    status: "active",
  },
  {
    tenantId: TENANT_ID,
    name: "Opel Combo",
    licensePlate: "NRW-C789",
    type: "transporter",
    capacityPersons: 2,
    status: "active",
  },
];
const insertedVehicles = await db
  .insert(schema.vehicles)
  .values(demoVehicles)
  .onConflictDoNothing()
  .returning();
console.log("✅ Vehicles seeded: 5 demo vehicles");

// Get the main user for demo assignments
const mainUser = await db
  .select({ id: schema.users.id })
  .from(schema.users)
  .where(eq(schema.users.email, DEMO_EMAIL))
  .limit(1);
const mainUserId = mainUser[0]?.id || "user-001";

// 5. Vehicle driver assignments - Demo assignments
const demoDriverAssignments: schema.NewVehicleDriverAssignment[] = [
  {
    tenantId: TENANT_ID,
    vehicleId: insertedVehicles[0]?.id || "",
    userId: mainUserId,
    status: "active",
    validFrom: new Date("2025-01-01"),
    validTo: null,
    notes: "Hauptfahrer",
  },
  {
    tenantId: TENANT_ID,
    vehicleId: insertedVehicles[1]?.id || "",
    userId: mainUserId,
    status: "active",
    validFrom: new Date("2025-01-01"),
    validTo: null,
    notes: "Hauptfahrer",
  },
];
await db
  .insert(schema.vehicleDriverAssignments)
  .values(demoDriverAssignments)
  .onConflictDoNothing();
console.log("✅ Vehicle driver assignments seeded: 2 assignments");

// 6. Vehicle logbook - Demo entries
const demoLogbook: schema.NewVehicleLogbook[] = [
  {
    tenantId: TENANT_ID,
    vehicleId: insertedVehicles[0]?.id || "",
    userId: mainUserId,
    reason: "tour",
    status: "completed",
    startedAt: new Date("2025-05-10T08:00:00Z"),
    endedAt: new Date("2025-05-10T16:00:00Z"),
    startMileage: 45230,
    endMileage: 45310,
    notes: "Morgentour - 3 Patienten",
  },
  {
    tenantId: TENANT_ID,
    vehicleId: insertedVehicles[0]?.id || "",
    userId: mainUserId,
    reason: "tour",
    status: "completed",
    startedAt: new Date("2025-05-11T08:00:00Z"),
    endedAt: new Date("2025-05-11T14:00:00Z"),
    startMileage: 45310,
    endMileage: 45385,
    notes: "Vormittagstour",
  },
  {
    tenantId: TENANT_ID,
    vehicleId: insertedVehicles[1]?.id || "",
    userId: mainUserId,
    reason: "maintenance",
    status: "completed",
    startedAt: new Date("2025-05-09T09:00:00Z"),
    endedAt: new Date("2025-05-09T12:00:00Z"),
    startMileage: 67200,
    endMileage: 67200,
    notes: "Regelmäßige Wartung",
  },
];
await db.insert(schema.vehicleLogbook).values(demoLogbook).onConflictDoNothing();
console.log("✅ Vehicle logbook entries seeded: 3 entries");

// Sub-tenants seeding (Teilmandanten)
const existingSubTenants = await db
  .select({ id: schema.subTenants.id })
  .from(schema.subTenants)
  .where(eq(schema.subTenants.tenantId, TENANT_ID))
  .limit(1);

if (existingSubTenants.length === 0) {
  const subTenantsData = [
    {
      tenantId: TENANT_ID,
      name: "Zentrale Düsseldorf",
      address: {
        street: "Königsallee 61",
        postalCode: "40212",
        city: "Düsseldorf",
        country: "DE",
      },
      contactPerson: "Petra Meier",
      phoneNumber: "+49 211 1234567",
      email: "duesseldorf@sonnenschein.pflege",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: TENANT_ID,
      name: "Filiale Köln",
      address: {
        street: "Hohe Straße 78",
        postalCode: "50667",
        city: "Köln",
        country: "DE",
      },
      contactPerson: "Thomas Weber",
      phoneNumber: "+49 221 9876543",
      email: "koeln@sonnenschein.pflege",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: TENANT_ID,
      name: "Filiale Dortmund",
      address: {
        street: "Westenhellweg 150",
        postalCode: "44135",
        city: "Dortmund",
        country: "DE",
      },
      contactPerson: "Sabine Hoffmann",
      phoneNumber: "+49 231 1122334",
      email: "dortmund@sonnenschein.pflege",
      isActive: true,
      isDraft: false,
    },
  ];
  await db.insert(schema.subTenants).values(subTenantsData);
  console.log("✅ Sub-tenants seeded: 3 branch offices (Düsseldorf, Köln, Dortmund)");
} else {
  console.log("ℹ️  Sub-tenants already exist, skipping");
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

await client.end();
