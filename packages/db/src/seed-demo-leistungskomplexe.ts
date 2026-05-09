import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import { and, eq, lte } from "drizzle-orm";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "test-tenant-001";

async function seedLeistungskomplexe() {
  console.log("🌱 Seeding Leistungskomplexe for NRW...");

  // List of LKs to enable (example IDs)
  const lkNumbers = [
    "01a", "02", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16"
  ];

  const bundesland = "NRW";

  // Fetch all LKs for NRW with valid_from on or before today
  const leistungskomplexe = await db.query.leistungskomplexe.findMany({
    where: and(
      eq(schema.leistungskomplexe.bundesland, bundesland),
      lte(schema.leistungskomplexe.validFrom, new Date().toISOString().split("T")[0])
    ),
  });

  // Filter to only the desired LKs
  const filteredLks = leistungskomplexe.filter(lk => lkNumbers.includes(lk.lkNumber));

  console.log(`Found ${filteredLks.length} Leistungskomplexe to seed.`);

  // Insert into tenant's contract_leistungen (assuming many-to-many join table)
  for (const lk of filteredLks) {
    await db
      .insert(schema.contractLeistungen)
      .values({
        tenantId: TENANT_ID,
        leistungskomplexId: lk.id,
      })
      .onConflictDoNothing();
  }

  console.log(`✅ Seeded ${filteredLks.length} Leistungskomplexe for tenant.`);
}

seedLeistungskomplexe()
  .catch(console.error)
  .finally(async () => {
    await client.end();
  });
