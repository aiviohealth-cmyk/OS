import { eq } from "drizzle-orm";
import { db } from "../../src/client.ts";
import { kostentraeger, staff, sub_tenants, tenantConfig, tenants } from "../../src/schema/index";
import { leistungskomplexe } from "../../src/schema/leistungskomplexe";

const SONNENSCHEIN_TENANT_ID = "sonnenschein-demo-001";

async function seedSonnenschein() {
  console.log("🌱 Seeding demo data for Pflegedienst Sonnenschein...");

  // 1. Create main tenant
  console.log("  → Creating tenant record for Pflegedienst Sonnenschein");
  await db
    .insert(tenants)
    .values({
      id: SONNENSCHEIN_TENANT_ID,
      name: "Pflegedienst Sonnenschein",
      slug: "sonnenschein",
      bundesland: "NRW",
      ikNummer: "100000001",
    })
    .onConflictDoUpdate({
      target: tenants.id,
      set: {
        name: "Pflegedienst Sonnenschein",
        slug: "sonnenschein",
        bundesland: "NRW",
        ikNummer: "100000001",
        updatedAt: new Date(),
      },
    });

  // 2. Create sub-tenants (branch offices)
  console.log("  → Creating sub-tenant records for branch offices");
  const subTenantsData = [
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Beratungsbüro",
      address: {
        street: "Königsallee",
        houseNumber: "61",
        postcode: "40212",
        city: "Düsseldorf",
        countryCode: "DE",
      },
      contactPerson: "Petra Meier",
      phoneNumber: "+49 211 1234567",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Wohngemeinschaft",
      address: {
        street: "Gartenstraße",
        houseNumber: "45",
        postcode: "50667",
        city: "Köln",
        countryCode: "DE",
      },
      contactPerson: "Thomas Weber",
      phoneNumber: "+49 221 9876543",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Betreutes Wohnen",
      address: {
        street: "Hauptplatz",
        houseNumber: "12",
        postcode: "44135",
        city: "Dortmund",
        countryCode: "DE",
      },
      contactPerson: "Sabine Hoffmann",
      phoneNumber: "+49 231 1122334",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Integrierte Tagespflege",
      address: {
        street: "Bahnhofstraße",
        houseNumber: "88",
        postcode: "48143",
        city: "Münster",
        countryCode: "DE",
      },
      contactPerson: "Michael Schulz",
      phoneNumber: "+49 251 5566778",
      isActive: true,
      isDraft: false,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Betreuungsgruppe",
      address: {
        street: "Kirchgasse",
        houseNumber: "3",
        postcode: "53111",
        city: "Bonn",
        countryCode: "DE",
      },
      contactPerson: "Anna Wagner",
      phoneNumber: "+49 228 9988776",
      isActive: true,
      isDraft: false,
    },
  ];

  await db.insert(sub_tenants).values(subTenantsData).onConflictDoNothing();

  // 3. Add organizational staff members
  console.log("  → Adding organizational staff members");
  const staffData = [
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      firstName: "Petra",
      lastName: "Meier",
      email: "petra.meier@sonnenschein.pflege",
      phone: "+49 211 1234567",
      qualifications: ["Pflegefachkraft", "Wundexperte"],
      employmentType: "vollzeit",
      weeklyHours: 40,
      status: "active",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      firstName: "Thomas",
      lastName: "Weber",
      email: "thomas.weber@sonnenschein.pflege",
      phone: "+49 221 9876543",
      qualifications: ["Pflegefachkraft", "Koordination"],
      employmentType: "vollzeit",
      weeklyHours: 40,
      status: "active",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      firstName: "Sabine",
      lastName: "Hoffmann",
      email: "sabine.hoffmann@sonnenschein.pflege",
      phone: "+49 231 1122334",
      qualifications: ["Pflegefachkraft", "Hospizbegleitung"],
      employmentType: "teilzeit",
      weeklyHours: 30,
      status: "active",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      firstName: "Michael",
      lastName: "Schulz",
      email: "michael.schulz@sonnenschein.pflege",
      phone: "+49 211 1234568",
      qualifications: ["Pflegefachkraft"],
      employmentType: "teilzeit",
      weeklyHours: 25,
      status: "active",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      firstName: "Anna",
      lastName: "Wagner",
      email: "anna.wagner@sonnenschein.pflege",
      phone: "+49 211 1234569",
      qualifications: ["Pflegefachkraft"],
      employmentType: "minijob",
      weeklyHours: 15,
      status: "active",
    },
  ];

  await db.insert(staff).values(staffData).onConflictDoNothing();

  // 4. Add billing and compliance metadata
  console.log("  → Adding billing and compliance metadata");

  // Kostenträger (Pflegekassen)
  const kostentraegerData = [
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "AOK Rheinland/Hamm",
      ikNummer: "680217027",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "DAK-Gesundheit",
      ikNummer: "103308016",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Techniker Krankenkasse (TK)",
      ikNummer: "110312017",
      type: "pflegekasse",
      active: true,
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Barmer",
      ikNummer: "100000000",
      type: "pflegekasse",
      active: true,
    },
  ];

  await db.insert(kostentraeger).values(kostentraegerData).onConflictDoNothing();

  // Tenant configuration
  await db
    .insert(tenantConfig)
    .values({
      tenantId: SONNENSCHEIN_TENANT_ID,
      logoUrl: "https://sonnenschein.pflege/logo.png",
      strasseHausnummer: "Königsallee 61",
      plzOrt: "40212 Düsseldorf",
      telefon: "+49 211 1234567",
      email: "info@sonnenschein.pflege",
      datenschutzbeauftragterName: "Dr. Hans Müller",
      datenschutzbeauftragterEmail: "dsgvo@sonnenschein.pflege",
      selfServiceEnabled: true,
      availabilityFeatureEnabled: true,
    })
    .onConflictDoUpdate({
      target: tenantConfig.tenantId,
      set: {
        logoUrl: "https://sonnenschein.pflege/logo.png",
        strasseHausnummer: "Königsallee 61",
        plzOrt: "40212 Düsseldorf",
        telefon: "+49 211 1234567",
        email: "info@sonnenschein.pflege",
        datenschutzbeauftragterName: "Dr. Hans Müller",
        datenschutzbeauftragterEmail: "dsgvo@sonnenschein.pflege",
        selfServiceEnabled: true,
        availabilityFeatureEnabled: true,
        updatedAt: new Date(),
      },
    });

  console.log("✅ Pflegedienst Sonnenschein demo data seeded successfully!");

  // Seed Leistungskataloge
  console.log("  → Seeding NRW Leistungskataloge");
  await import("./leistungskataloge-nrw.ts").then((module) => module.seedLeistungskatalogeNRW());
}

seedSonnenschein().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
