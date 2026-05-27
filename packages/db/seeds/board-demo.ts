import { randomBytes, scryptSync } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "../src/client.js";
import { tenants, users } from "../src/schema/index.js";
import { leistungskomplexe, sgbTypeLkEnum } from "../src/schema/leistungskomplexe.js";
import { tenantConfig } from "../src/schema/tenant_config.js";
import { vehicleStatusEnum, vehicleTypeEnum, vehicles } from "../src/schema/vehicles.js";
import { nrwLeistungskomplexe } from "./nrw-leistungskomplexe.js";
import { patients, kostentraeger } from "../src/schema/index.js";

const TENANT_ID = "sonnenschein-demo-001";
const DEMO_EMAIL = "board@sonnenschein.pflege";
const DEMO_PASSWORD = "Sonnenschein2026!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

// Realistic demo users with German names and proper roles
const DEMO_USERS = [
  {
    email: "gf@sonnenschein.pflege",
    firstName: "Anna",
    lastName: "Müller",
    role: "admin" as const,
    description: "Geschäftsführung",
  },
  {
    email: "pdl@sonnenschein.pflege",
    firstName: "Stefan",
    lastName: "Becker",
    role: "coordinator" as const,
    description: "Pflegedienstleitung",
  },
  {
    email: "pflege1@sonnenschein.pflege",
    firstName: "Lisa",
    lastName: "Schmidt",
    role: "caregiver" as const,
    description: "Pflegefachkraft",
  },
  {
    email: "pflege2@sonnenschein.pflege",
    firstName: "Tobias",
    lastName: "Wagner",
    role: "caregiver" as const,
    description: "Pflegehilfskraft",
  },
  {
    email: "admin@sonnenschein.pflege",
    firstName: "Sandra",
    lastName: "Hoffmann",
    role: "admin" as const,
    description: "Verwaltung",
  },
  {
    email: "pflege3@sonnenschein.pflege",
    firstName: "Markus",
    lastName: "Klein",
    role: "caregiver" as const,
    description: "Pflegefachkraft",
  },
  {
    email: "pdl2@sonnenschein.pflege",
    firstName: "Julia",
    lastName: "Bauer",
    role: "coordinator" as const,
    description: "Stellv. Pflegedienstleitung",
  },
  {
    email: "gf2@sonnenschein.pflege",
    firstName: "Christoph",
    lastName: "Weber",
    role: "admin" as const,
    description: "Geschäftsführung",
  },
];

async function seedBoardDemo() {
  console.log("🌱 Seeding board demo data...");

  // 1. Ensure demo tenant exists
  await db
    .insert(tenants)
    .values({
      id: TENANT_ID,
      name: "Pflegedienst Sonnenschein GmbH",
      slug: "sonnenschein-demo",
      bundesland: "NRW",
      ikNummer: "123456789",
    })
    .onConflictDoNothing();

  console.log("✅ Tenant created/updated");

  // 2. Create tenant config (Tab 1 - Organisationsdaten)
  await db
    .insert(tenantConfig)
    .values({
      tenantId: TENANT_ID,
      strasseHausnummer: "Hauptstraße 42",
      plzOrt: "10115 Berlin",
      telefon: "+49 30 12345678",
      email: "info@sonnenschein-pflege.de",
      datenschutzbeauftragterName: "Dr. Max Mustermann",
      datenschutzbeauftragterEmail: "datenschutz@sonnenschein-pflege.de",
      selfServiceEnabled: true,
      availabilityFeatureEnabled: true,
      aktivierteLkIds: [],
    })
    .onConflictDoNothing();

  console.log("✅ Tenant config created (Tab 1 complete)");

  // 3. Seed NRW Leistungskomplexe (Tab 2 - Leistungskataloge)
  const existingLkCount = await db
    .select({ count: leistungskomplexe.count() })
    .from(leistungskomplexe)
    .where(eq(leistungskomplexe.bundesland, "NRW"));

  if (existingLkCount[0]?.count === 0 || !existingLkCount[0]) {
    // Add some SGB V entries for NRW (treatment nursing - Behandlungspflege)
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
    const nrwSgbXILeistungen = nrwLeistungskomplexe.map((lk) => ({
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
      `✅ Leistungskomplexe seeded: ${nrwSgbXILeistungen.length} SGB XI + ${nrwSgbVLeistungen.length} SGB V (Tab 2 complete)`
    );
  } else {
    console.log("✅ Leistungskomplexe already exist");
  }

  // 4. Seed demo vehicles (Tab 3 - Fuhrparkverwaltung)
  const existingVehicles = await db
    .select({ count: vehicles.count() })
    .from(vehicles)
    .where(eq(vehicles.tenantId, TENANT_ID));

  if (existingVehicles[0]?.count === 0 || !existingVehicles[0]) {
    await db.insert(vehicles).values([
      {
        tenantId: TENANT_ID,
        name: "VW Caddy",
        licensePlate: "NRW-PF 1234",
        type: "pkw",
        capacityPersons: 5,
        notes: "Hauptfahrzeug für Außeneinsätze",
        status: "active",
      },
      {
        tenantId: TENANT_ID,
        name: "Ford Transit Custom",
        licensePlate: "NRW-PF 5678",
        type: "transporter",
        capacityPersons: 3,
        notes: "Für Materialtransport und Rollstühle",
        status: "active",
      },
      {
        tenantId: TENANT_ID,
        name: "Fahrrad E-Bike 1",
        licensePlate: null,
        type: "e-bike",
        capacityPersons: 1,
        notes: "Für schnelle Hausbesuche im Stadtzentrum",
        status: "active",
      },
      {
        tenantId: TENANT_ID,
        name: "Fahrrad E-Bike 2",
        licensePlate: null,
        type: "e-bike",
        capacityPersons: 1,
        notes: "Reservefahrzeug",
        status: "active",
      },
      {
        tenantId: TENANT_ID,
        name: "Toyota Prius Hybrid",
        licensePlate: "NRW-PF 9012",
        type: "pkw",
        capacityPersons: 5,
        notes: "Dienstfahrzeug mit geringerem Verbrauch",
        status: "active",
      },
    ]);

    console.log("✅ Vehicles seeded: 5 demo vehicles (Tab 3 complete)");
  } else {
    console.log("✅ Vehicles already exist");
  }

  // 5. Create demo users with realistic German names
  console.log("\n👥 Seeding demo users with realistic names...");
  for (const userConfig of DEMO_USERS) {
    const existingUser = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.tenantId, TENANT_ID), eq(users.email, userConfig.email)))
      .limit(1);

    if (existingUser.length === 0) {
      await db.insert(users).values({
        tenantId: TENANT_ID,
        email: userConfig.email,
        passwordHash: hashPassword(DEMO_PASSWORD),
        firstName: userConfig.firstName,
        lastName: userConfig.lastName,
        role: userConfig.role,
        active: true,
      });
      console.log(
        `  ✅ Created: ${userConfig.firstName} ${userConfig.lastName} (${userConfig.email}) - ${userConfig.description}`
      );
    } else {
      console.log(`  ℹ️  Exists: ${userConfig.email}`);
    }
  }

  // 6. Ensure board demo user exists (for Board access)
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (existing.length > 0) {
    console.log(`  → Board user ${DEMO_EMAIL} already exists, skipping.`);
  } else {
    await db.insert(users).values({
      tenantId: TENANT_ID,
      email: DEMO_EMAIL,
      passwordHash: hashPassword(DEMO_PASSWORD),
      firstName: "Board",
      lastName: "Zugang",
      role: "admin",
      active: true,
    });

    console.log("✅ Board access user created");
  }

  // 7. Seed Kostenträger (required for patients FK)
  console.log("\n🏛️  Creating Kostenträger...");
  const kostentraegerData = [
    {
      tenantId: TENANT_ID,
      name: "AOK NRW",
      ikNummer: "680217027",
      type: "pflegekasse" as const,
      active: true,
    },
    {
      tenantId: TENANT_ID,
      name: "DAK-Gesundheit",
      ikNummer: "103308016",
      type: "pflegekasse" as const,
      active: true,
    },
    {
      tenantId: TENANT_ID,
      name: "Techniker Krankenkasse (TK) NRW",
      ikNummer: "110312017",
      type: "pflegekasse" as const,
      active: true,
    },
  ];

  const kostentraegerResult = await db
    .insert(kostentraeger)
    .values(kostentraegerData)
    .onConflictDoNothing()
    .returning();

  const kostentraegerIds = kostentraegerResult.map((kt) => kt.id);
  console.log(`✅ Kostenträger created: ${kostentraegerResult.length}`);

  // 8. Seed demo patients (12 patients with realistic German names)
  console.log("\n👥 Creating demo patients...");
  const patientNames = [
    { first: "Anna", last: "Müller" },
    { first: "Maria", last: "Schmidt" },
    { first: "Klaus", last: "Weber" },
    { first: "Gisela", last: "Becker" },
    { first: "Helmut", last: "Fischer" },
    { first: "Inge", last: "Wagner" },
    { first: "Werner", last: "Braun" },
    { first: "Gertrude", last: "Hoffmann" },
    { first: "Ernst", last: "Neumann" },
    { first: "Christa", last: "Klein" },
    { first: "Robert", last: "Krause" },
    { first: "Waltraud", last: "Lang" },
  ];

  const existingPatientCount = await db
    .select({ count: patients.count() })
    .from(patients)
    .where(eq(patients.tenantId, TENANT_ID));

  if (existingPatientCount[0]?.count === 0 || !existingPatientCount[0]) {
    const patientData = patientNames.map((name, index) => ({
      tenantId: TENANT_ID,
      firstName: name.first,
      lastName: name.last,
      dateOfBirth: new Date(
        1940 + Math.floor(index / 3),
        Math.floor(Math.random() * 12),
        Math.floor(Math.random() * 28 + 1)
      )
        .toISOString()
        .split("T")[0],
      gender: index % 2 === 0 ? "female" : "male",
      pflegeGrad: (["pg1", "pg2", "pg3", "pg4", "pg5"] as const)[Math.floor(Math.random() * 5)],
      pflegeGradSince: new Date(2024, 0, 1).toISOString().split("T")[0],
      kostentraegerId: kostentraegerIds[index % kostentraegerIds.length],
      versichertenNummer: `V${String.fromCharCode(65 + (index % 26))}${100000000 + index * 12345}`,
      street: [
        "Hauptstraße",
        "Bahnhofstraße",
        "Kirchstraße",
        "Gartenstraße",
        "Schulstraße",
        "Marktstraße",
      ][index % 6],
      houseNumber: (index + 1).toString(),
      postalCode: ["10115", "10117", "10119", "10178", "10179", "10243"][index % 6],
      city: ["Berlin", "Berlin", "Berlin", "Berlin", "Berlin", "Berlin"][index % 6],
      phone: `+49 30 ${1000000 + index * 1234}`,
      email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@example.com`,
      status: "active" as const,
      consentGivenAt: new Date(),
    }));

    await db.insert(patients).values(patientData);
    console.log(`✅ Patients created: ${patientData.length}`);
  } else {
    console.log(`ℹ️  Patients already exist (${existingPatientCount[0].count})`);
  }

  console.log("\n✅ Board demo seed complete!");
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log(`   Tenant:   ${TENANT_ID}`);
  console.log(`   Demo users: ${DEMO_USERS.length} realistic names seeded`);
}

// Export for use in other scripts
export default seedBoardDemo;

// Run if executed directly
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  seedBoardDemo().catch((err) => {
    console.error("❌ Board demo seed failed:", err);
    process.exit(1);
  });
}
