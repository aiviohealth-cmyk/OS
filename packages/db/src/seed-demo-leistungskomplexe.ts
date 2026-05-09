import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

const VALID_FROM = "2024-01-01";

const NRW_LKS = [
  {
    lkNumber: "01a",
    name: "Kleine Körperpflege",
    sgbType: "XI" as const,
    basePriceCents: 1340,
    timeMinutes: 15,
  },
  {
    lkNumber: "02",
    name: "Große Körperpflege",
    sgbType: "XI" as const,
    basePriceCents: 2380,
    timeMinutes: 25,
  },
  {
    lkNumber: "04",
    name: "Mundgerechtes Zubereiten von Mahlzeiten",
    sgbType: "XI" as const,
    basePriceCents: 580,
    timeMinutes: 5,
  },
  {
    lkNumber: "05",
    name: "Hilfe bei der Nahrungsaufnahme",
    sgbType: "XI" as const,
    basePriceCents: 1400,
    timeMinutes: 20,
  },
  {
    lkNumber: "06",
    name: "Hilfe beim Aufsuchen/Verlassen des Bettes",
    sgbType: "XI" as const,
    basePriceCents: 940,
    timeMinutes: 10,
  },
  {
    lkNumber: "07",
    name: "An-/Auskleiden",
    sgbType: "XI" as const,
    basePriceCents: 770,
    timeMinutes: 10,
  },
  {
    lkNumber: "08",
    name: "Hilfe beim Transfer",
    sgbType: "XI" as const,
    basePriceCents: 1340,
    timeMinutes: 15,
  },
  {
    lkNumber: "09",
    name: "Hilfe bei der Körperpflege (teilweise)",
    sgbType: "XI" as const,
    basePriceCents: 1050,
    timeMinutes: 12,
  },
  {
    lkNumber: "10",
    name: "Darm- und Blasenpflege",
    sgbType: "XI" as const,
    basePriceCents: 1820,
    timeMinutes: 20,
  },
  {
    lkNumber: "11",
    name: "Hilfe bei der Wohnungsreinigung",
    sgbType: "XI" as const,
    basePriceCents: 2380,
    timeMinutes: 30,
  },
  {
    lkNumber: "12",
    name: "Hilfe beim Waschen der Wäsche",
    sgbType: "XI" as const,
    basePriceCents: 770,
    timeMinutes: 10,
  },
  {
    lkNumber: "13",
    name: "Begleitung bei Arzt- und Behördengängen",
    sgbType: "XI" as const,
    basePriceCents: 2100,
    timeMinutes: 30,
  },
  {
    lkNumber: "14",
    name: "Beratungs- und Koordinationsgespräch",
    sgbType: "XI" as const,
    basePriceCents: 1750,
    timeMinutes: 20,
  },
  {
    lkNumber: "15",
    name: "Einkaufen",
    sgbType: "XI" as const,
    basePriceCents: 1680,
    timeMinutes: 25,
  },
  {
    lkNumber: "16",
    name: "Kochen",
    sgbType: "XI" as const,
    basePriceCents: 1260,
    timeMinutes: 20,
  },
];

async function seedLeistungskomplexe() {
  console.log("🌱 Seeding NRW Leistungskomplexe catalog...");

  for (const lk of NRW_LKS) {
    await db
      .insert(schema.leistungskomplexe)
      .values({
        bundesland: "NRW",
        lkNumber: lk.lkNumber,
        name: lk.name,
        sgbType: lk.sgbType,
        basePriceCents: lk.basePriceCents,
        timeMinutes: lk.timeMinutes,
        validFrom: VALID_FROM,
      })
      .onConflictDoNothing();
  }

  console.log(`✅ Seeded ${NRW_LKS.length} NRW Leistungskomplexe.`);
}

seedLeistungskomplexe()
  .catch(console.error)
  .finally(async () => {
    await client.end();
  });
