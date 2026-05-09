import { db } from "../src/client.js";
import {
  tenants,
  patients,
  kostentraeger,
  staff,
  contracts,
  contractLeistungen,
  leistungskomplexe,
} from "../src/schema/index.js";
import { sql } from "drizzle-orm";

const TENANT_ID = "test-tenant-001";

async function seedStammdaten() {
  console.log("🌱 Seeding Stammdaten...");

  // 1. Create test tenant
  console.log("  → Creating tenant...");
  await db
    .insert(tenants)
    .values({
      id: TENANT_ID,
      name: "Test Pflegedienst",
      slug: "test-pflegedienst",
      bundesland: "NRW",
      ikNummer: "123456789",
    })
    .onConflictDoNothing();

  // 2. Seed Kostenträger (NRW Krankenversicherungen)
  console.log("  → Creating Kostenträger...");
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

  // 3. Seed Patients (20 test patients)
  console.log("  → Creating test patients...");
  const patientNames = [
    { first: "Anna", last: "Mueller" },
    { first: "Maria", last: "Schmitz" },
    { first: "Klaus", last: "Weber" },
    { first: "Gisela", last: "Becker" },
    { first: "Helmut", last: "Fischer" },
    { first: "Inge", last: "Wagner" },
    { first: "Werner", last: "Braun" },
    { first: "Gertrude", last: "Hoffmann" },
    { first: "Ernst", last: "Neumann" },
    { first: "Christa", last: "Keller" },
    { first: "Robert", last: "Kraemer" },
    { first: "Waltraud", last: "Lang" },
    { first: "Rolf", last: "Maurer" },
    { first: "Hildegard", last: "Otto" },
    { first: "Dieter", last: "Pfeiffer" },
    { first: "Erika", last: "Quelle" },
    { first: "Friedrich", last: "Richter" },
    { first: "Helene", last: "Schmidt" },
    { first: "Gustav", last: "Tietze" },
    { first: "Gerda", last: "Uhlmann" },
  ];

  const patientData = patientNames.map((name, index) => ({
    tenantId: TENANT_ID,
    firstName: name.first,
    lastName: name.last,
    dateOfBirth: new Date(
      1940 + Math.floor(index / 5),
      Math.random() * 12,
      Math.random() * 28 + 1,
    )
      .toISOString()
      .split("T")[0],
    gender: index % 2 === 0 ? "female" : "male",
    pflegeGrad: (["pg1", "pg2", "pg3", "pg4", "pg5"] as const)[
      Math.floor(Math.random() * 5)
    ],
    pflegeGradSince: new Date(2024, 0, 1).toISOString().split("T")[0],
    kostentraegerId: kostentraegerIds[index % kostentraegerIds.length],
    versichertenNummer: `V${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
    street: `${Math.floor(Math.random() * 150) + 1}. Markt`,
    houseNumber: (index + 1).toString(),
    postalCode: `4${Math.floor(Math.random() * 8)}${Math.floor(
      Math.random() * 100,
    )
      .toString()
      .padStart(2, "0")}`,
    city: ["Düsseldorf", "Köln", "Dortmund", "Essen", "Duisburg", "Bochum"][
      index % 6
    ],
    phone: `+49${Math.floor(Math.random() * 9000000000)
      .toString()
      .padStart(10, "0")}`,
    email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@example.com`,
    status: "active" as const,
    consentGivenAt: new Date().toISOString(),
  }));

  const patientResult = await db
    .insert(patients)
    .values(patientData)
    .onConflictDoNothing()
    .returning();
  const patientIds = patientResult.map((p) => p.id);

  // 4. Seed Staff (10 test staff members)
  console.log("  → Creating test staff...");
  const staffNames = [
    { first: "Petra", last: "Beyer" },
    { first: "Silke", last: "Dörner" },
    { first: "Anja", last: "Eberhardt" },
    { first: "Daniela", last: "Frank" },
    { first: "Gabriele", last: "Groß" },
    { first: "Heike", last: "Hillmann" },
    { first: "Iris", last: "Jansen" },
    { first: "Juliane", last: "Kaiser" },
    { first: "Kristin", last: "Lindner" },
    { first: "Lydia", last: "Möller" },
  ];

  const staffData = staffNames.map((name, index) => ({
    tenantId: TENANT_ID,
    firstName: name.first,
    lastName: name.last,
    dateOfBirth: new Date(
      1990 + Math.floor(index / 5),
      Math.random() * 12,
      Math.random() * 28 + 1,
    )
      .toISOString()
      .split("T")[0],
    gender: "female" as const,
    phone: `+49${Math.floor(Math.random() * 9000000000)
      .toString()
      .padStart(10, "0")}`,
    email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@aivio.test`,
    street: `${Math.floor(Math.random() * 150) + 1}. Str.`,
    houseNumber: (index + 1).toString(),
    postalCode: `4${Math.floor(Math.random() * 8)}${Math.floor(
      Math.random() * 100,
    )
      .toString()
      .padStart(2, "0")}`,
    city: ["Düsseldorf", "Köln", "Dortmund", "Essen", "Duisburg"][index % 5],
    qualifications: ["Pflegefachkraft", "HK"],
    employmentType: "vollzeit" as const,
    weeklyHours: 40,
    startDate: new Date(2024, 0, 1).toISOString().split("T")[0],
    status: "active" as const,
    availability: {
      mon: [{ start: "08:00", end: "17:00" }],
      tue: [{ start: "08:00", end: "17:00" }],
      wed: [{ start: "08:00", end: "17:00" }],
      thu: [{ start: "08:00", end: "17:00" }],
      fri: [{ start: "08:00", end: "17:00" }],
    },
  }));

  const staffResult = await db
    .insert(staff)
    .values(staffData)
    .onConflictDoNothing()
    .returning();
  const staffIds = staffResult.map((s) => s.id);

  // 5. Seed Contracts (assign patients to kostentraeger with contracts)
  console.log("  → Creating test contracts...");
  const contractData = patientIds.slice(0, 15).map((patientId, index) => ({
    tenantId: TENANT_ID,
    patientId,
    kostentraegerId: kostentraegerIds[index % kostentraegerIds.length],
    contractNumber: `KV-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
    sgbType: "XI" as const,
    bundesland: "NRW",
    startDate: new Date(2024, 0, 1).toISOString().split("T")[0],
    status: "active" as const,
  }));

  const contractResult = await db
    .insert(contracts)
    .values(contractData)
    .onConflictDoNothing()
    .returning();
  const contractIds = contractResult.map((c) => c.id);

  // 6. Seed Leistungskomplexe NRW (basic LK catalog)
  console.log("  → Creating NRW Leistungskomplexe catalog...");
  // Note: This should be populated from nrw-leistungskomplexe.ts seed file
  // For now, we'll just ensure a few basic LKs exist

  // Fetch or create sample LKs
  const sampleLks = await db.query.leistungskomplexe.findMany({ limit: 5 });

  if (sampleLks.length > 0) {
    // 7. Seed Contract Leistungen (assign LKs to contracts)
    console.log("  → Creating contract Leistungen assignments...");
    const contractLeistungenData = contractIds
      .slice(0, 10)
      .flatMap((contractId, i) =>
        sampleLks.slice(0, 3).map((lk) => ({
          tenantId: TENANT_ID,
          contractId,
          leistungskomplexId: lk.id,
          frequency: "daily" as const,
          unitsPerWeek: 5 + Math.floor(Math.random() * 3),
          validFrom: new Date(2024, 0, 1).toISOString().split("T")[0],
        })),
      );

    await db
      .insert(contractLeistungen)
      .values(contractLeistungenData)
      .onConflictDoNothing();
  }

  console.log("✅ Stammdaten seeding complete!");
  console.log(`   - Tenant: ${TENANT_ID}`);
  console.log(`   - Kostenträger: ${kostentraegerResult.length}`);
  console.log(`   - Patients: ${patientResult.length}`);
  console.log(`   - Staff: ${staffResult.length}`);
  console.log(`   - Contracts: ${contractResult.length}`);
}

// Run seed
seedStammdaten().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
