import { db } from "../../src/client.ts";
import {
  tenants,
  sub_tenants,
  staff,
  kostentraeger,
  tenantConfig
} from "../../src/schema/index";
import { eq } from "drizzle-orm";
import { leistungskomplexe } from "../../src/schema/leistungskomplexe"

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
      name: "Zentrale Düsseldorf",
      type: "branch",
      status: "active",
      addressStreet: "Königsallee",
      addressHouseNumber: "61",
      addressPostcode: "40212",
      addressCity: "Düsseldorf",
      addressCountryCode: "DE",
      contactName: "Petra Meier",
      contactPhone: "+49 211 1234567",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Filiale Köln",
      type: "branch",
      status: "active",
      addressStreet: "Hohe Straße",
      addressHouseNumber: "78",
      addressPostcode: "50667",
      addressCity: "Köln",
      addressCountryCode: "DE",
      contactName: "Thomas Weber",
      contactPhone: "+49 221 9876543",
    },
    {
      tenantId: SONNENSCHEIN_TENANT_ID,
      name: "Filiale Dortmund",
      type: "branch",
      status: "active",
      addressStreet: "Westenhellweg",
      addressHouseNumber: "150",
      addressPostcode: "44135",
      addressCity: "Dortmund",
      addressCountryCode: "DE",
      contactName: "Sabine Hoffmann",
      contactPhone: "+49 231 1122334",
    },
  ];

  await db
    .insert(sub_tenants)
    .values(subTenantsData)
    .onConflictDoNothing();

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

  await db
    .insert(staff)
    .values(staffData)
    .onConflictDoNothing();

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

  await db
    .insert(kostentraeger)
    .values(kostentraegerData)
    .onConflictDoNothing();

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

