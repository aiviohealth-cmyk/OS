import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const TENANT_ID = "test-tenant-001";

async function seedVehicles() {
  console.log("🌱 Seeding Demo Vehicles...");

  const vehicles = [
    {
      name: "Opel Astra",
      licensePlate: "OP-EL 123",
      type: "pkw" as const,
      capacityPersons: 4,
      notes: "Standard-PKW für Touren",
    },
    {
      name: "E-Bike Max",
      licensePlate: "KEIN-KENNZ",
      type: "e-bike" as const,
      capacityPersons: 1,
      notes: "Elektrofahrrad für kurze Strecken",
    },
    {
      name: "VW Transporter",
      licensePlate: "VW-T 456",
      type: "transporter" as const,
      capacityPersons: 2,
      notes: "Für Materialtransport",
    },
  ];

  for (const vehicle of vehicles) {
    await db
      .insert(schema.vehicles)
      .values({
        ...vehicle,
        tenantId: TENANT_ID,
      })
      .onConflictDoNothing();
  }

  console.log(`✅ Seeded ${vehicles.length} demo vehicles.`);
}

seedVehicles()
  .catch(console.error)
  .finally(async () => {
    await client.end();
  });

