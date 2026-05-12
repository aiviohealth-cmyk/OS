import { scryptSync, randomBytes } from "node:crypto";
import { db } from "../src/client.js";
import { tenants, users } from "../src/schema/index.js";
import { tenantConfig } from "../src/schema/tenant_config.js";
import { vehicles } from "../src/schema/vehicles.js";
import { leistungskomplexe } from "../src/schema/leistungskomplexe.js";
import { eq } from "drizzle-orm";
import { nrwLeistungskomplexe } from "./nrw-leistungskomplexe.js";

const TENANT_ID = "sonnenschein-demo-001";
const DEMO_EMAIL = "board@sonnenschein.pflege";
const DEMO_PASSWORD = "Sonnenschein2026!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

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
        name: "E-Roller 1",
        licensePlate: null,
        type: "roller",
        capacityPersons: 1,
        notes: "Für schnelle Hausbesuche im Stadtzentrum",
        status: "active",
      },
      {
        tenantId: TENANT_ID,
        name: "E-Roller 2",
        licensePlate: null,
        type: "roller",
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

  // 5. Ensure board demo user exists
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
      firstName: "Demo",
      lastName: "Board",
      role: "admin",
      active: true,
    });

    console.log("✅ Board demo user created");
  }

  console.log("\n✅ Board demo seed complete!");
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log(`   Tenant:   ${TENANT_ID}`);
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
