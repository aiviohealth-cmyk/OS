import { db } from "../src/client.js";
import {
  contractLeistungen,
  contracts,
  doctorsDirectory,
  kostentraeger,
  patients,
  staff,
  tenants,
} from "../src/schema/index.js";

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
    dateOfBirth: new Date(1940 + Math.floor(index / 5), Math.random() * 12, Math.random() * 28 + 1)
      .toISOString()
      .split("T")[0],
    gender: index % 2 === 0 ? "female" : "male",
    pflegeGrad: (["pg1", "pg2", "pg3", "pg4", "pg5"] as const)[Math.floor(Math.random() * 5)],
    pflegeGradSince: new Date(2024, 0, 1).toISOString().split("T")[0],
    kostentraegerId: kostentraegerIds[index % kostentraegerIds.length],
    versichertenNummer: `V${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
    street: `${Math.floor(Math.random() * 150) + 1}. Markt`,
    houseNumber: (index + 1).toString(),
    postalCode: `4${Math.floor(Math.random() * 8)}${Math.floor(Math.random() * 100)
      .toString()
      .padStart(2, "0")}`,
    city: ["Düsseldorf", "Köln", "Dortmund", "Essen", "Duisburg", "Bochum"][index % 6],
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
    dateOfBirth: new Date(1990 + Math.floor(index / 5), Math.random() * 12, Math.random() * 28 + 1)
      .toISOString()
      .split("T")[0],
    gender: "female" as const,
    phone: `+49${Math.floor(Math.random() * 9000000000)
      .toString()
      .padStart(10, "0")}`,
    email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@aivio.test`,
    street: `${Math.floor(Math.random() * 150) + 1}. Str.`,
    houseNumber: (index + 1).toString(),
    postalCode: `4${Math.floor(Math.random() * 8)}${Math.floor(Math.random() * 100)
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

  const staffResult = await db.insert(staff).values(staffData).onConflictDoNothing().returning();
  const _staffIds = staffResult.map((s) => s.id);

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

  // 6. Seed doctors_directory (global directory with 20+ doctors)
  console.log("  → Creating doctors directory...");
  const doctorsData = [
    {
      nachname: "Müller",
      vorname: "Thomas",
      fachgebiet: "Innere Medizin",
      plz: "80331",
      ort: "München",
      strasse: "Marienplatz 1",
    },
    {
      nachname: "Schmidt",
      vorname: "Andrea",
      fachgebiet: "Allgemeinmedizin",
      plz: "10117",
      ort: "Berlin",
      strasse: "Friedrichstraße 100",
    },
    {
      nachname: "Weber",
      vorname: "Michael",
      fachgebiet: "Kardiologie",
      plz: "20354",
      ort: "Hamburg",
      strasse: "Alsterchaussee 50",
    },
    {
      nachname: "Becker",
      vorname: "Sabine",
      fachgebiet: "Neurologie",
      plz: "50667",
      ort: "Köln",
      strasse: "Hohe Straße 12",
    },
    {
      nachname: "Fischer",
      vorname: "Wolfgang",
      fachgebiet: "Orthopädie",
      plz: "60311",
      ort: "Frankfurt",
      strasse: "Zeil 25",
    },
    {
      nachname: "Wagner",
      vorname: "Christine",
      fachgebiet: "Dermatologie",
      plz: "70173",
      ort: "Stuttgart",
      strasse: "Königstraße 30",
    },
    {
      nachname: "Hoffmann",
      vorname: "Peter",
      fachgebiet: "HNO",
      plz: "80331",
      ort: "München",
      strasse: "Sendlinger Straße 5",
    },
    {
      nachname: "Koch",
      vorname: "Monika",
      fachgebiet: "Augenheilkunde",
      plz: "01067",
      ort: "Dresden",
      strasse: "Prager Straße 8",
    },
    {
      nachname: "Richter",
      vorname: "Stefan",
      fachgebiet: "Psychiatrie",
      plz: "30159",
      ort: "Hannover",
      strasse: "Georgstraße 15",
    },
    {
      nachname: "Klein",
      vorname: "Birgit",
      fachgebiet: "Pädiatrie",
      plz: "04109",
      ort: "Leipzig",
      strasse: "Petersstraße 20",
    },
    {
      nachname: "Wolf",
      vorname: "Jürgen",
      fachgebiet: "Chirurgie",
      plz: "45127",
      ort: "Essen",
      strasse: "Kettwiger Straße 2",
    },
    {
      nachname: "Schröder",
      vorname: "Petra",
      fachgebiet: "Gynäkologie",
      plz: "28195",
      ort: "Bremen",
      strasse: "Sögestraße 40",
    },
    {
      nachname: "Neumann",
      vorname: "Rainer",
      fachgebiet: "Urologie",
      plz: "90402",
      ort: "Nürnberg",
      strasse: "Kaiserstraße 12",
    },
    {
      nachname: "Schwarz",
      vorname: "Gabriele",
      fachgebiet: "Radiologie",
      plz: "40211",
      ort: "Düsseldorf",
      strasse: "Schadowstraße 50",
    },
    {
      nachname: "Zimmermann",
      vorname: "Klaus",
      fachgebiet: "Gastroenterologie",
      plz: "68161",
      ort: "Mannheim",
      strasse: "Planken 10",
    },
    {
      nachname: "Braun",
      vorname: "Ute",
      fachgebiet: "Endokrinologie",
      plz: "97070",
      ort: "Würzburg",
      strasse: "Domstraße 3",
    },
    {
      nachname: "Krüger",
      vorname: "Hans",
      fachgebiet: "Onkologie",
      plz: "79098",
      ort: "Freiburg",
      strasse: "Kaiser-Joseph-Straße 200",
    },
    {
      nachname: "Hofmann",
      vorname: "Renate",
      fachgebiet: "Nephrologie",
      plz: "53111",
      ort: "Bonn",
      strasse: "Münsterplatz 5",
    },
    {
      nachname: "Hartmann",
      vorname: "Dieter",
      fachgebiet: "Pneumologie",
      plz: "47051",
      ort: "Duisburg",
      strasse: "Königsstraße 60",
    },
    {
      nachname: "Lange",
      vorname: "Helga",
      fachgebiet: "Rheumatologie",
      plz: "99084",
      ort: "Erfurt",
      strasse: "Anger 15",
    },
    {
      nachname: "Schmitt",
      vorname: "Bernd",
      fachgebiet: "Diabetologie",
      plz: "66111",
      ort: "Saarbrücken",
      strasse: "Bahnhofstraße 30",
    },
    {
      nachname: "Werner",
      vorname: "Gisela",
      fachgebiet: "Gerontologie",
      plz: "39104",
      ort: "Magdeburg",
      strasse: "Breiter Weg 100",
    },
  ];

  await db
    .insert(doctorsDirectory)
    .values(
      doctorsData.map((d) => ({
        ...d,
        postalCode: d.plz,
      }))
    )
    .onConflictDoNothing();

  // 7. Seed Leistungskomplexe NRW (basic LK catalog)
  console.log("  → Creating NRW Leistungskomplexe catalog...");
  // Note: This should be populated from nrw-leistungskomplexe.ts seed file
  // For now, we'll just ensure a few basic LKs exist

  // Fetch or create sample LKs
  const sampleLks = await db.query.leistungskomplexe.findMany({ limit: 5 });

  if (sampleLks.length > 0) {
    // 7. Seed Contract Leistungen (assign LKs to contracts)
    console.log("  → Creating contract Leistungen assignments...");
    const contractLeistungenData = contractIds.slice(0, 10).flatMap((contractId, _i) =>
      sampleLks.slice(0, 3).map((lk) => ({
        tenantId: TENANT_ID,
        contractId,
        leistungskomplexId: lk.id,
        frequency: "daily" as const,
        unitsPerWeek: 5 + Math.floor(Math.random() * 3),
        validFrom: new Date(2024, 0, 1).toISOString().split("T")[0],
      }))
    );

    await db.insert(contractLeistungen).values(contractLeistungenData).onConflictDoNothing();
  }

  console.log("✅ Stammdaten seeding complete!");
  console.log(`   - Tenant: ${TENANT_ID}`);
  console.log(`   - Kostenträger: ${kostentraegerResult.length}`);
  console.log(`   - Patients: ${patientResult.length}`);
  console.log(`   - Staff: ${staffResult.length}`);
  console.log(`   - Contracts: ${contractResult.length}`);
  console.log(`   - Doctors Directory: ${doctorsData.length}`);
}

// Run seed
seedStammdaten().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
