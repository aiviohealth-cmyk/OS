import { db } from "../src/client.js";
import { gkvDirectory } from "../src/schema/index.js";

const gkvEntries = [
  { name: "AOK Bayern", type: "AOK" },
  { name: "AOK Rheinland/Hamburg", type: "AOK" },
  { name: "AOK NordWest", type: "AOK" },
  { name: "AOK Nordost", type: "AOK" },
  { name: "AOK Baden-Württemberg", type: "AOK" },
  { name: "AOK Sachsen-Anhalt", type: "AOK" },
  { name: "AOK PLUS", type: "AOK" },
  { name: "AOK Hessen", type: "AOK" },
  { name: "AOK Niedersachsen", type: "AOK" },
  {
    name: "Techniker Krankenkasse",
    shortName: "TK",
    ikNummer: "261101220",
    type: "TK",
  },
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
  {
    name: "HMK – Heimat Krankenkasse",
    shortName: "HMK",
    ikNummer: "260310358",
    type: "HMK",
  },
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

export async function seedGkvDirectory() {
  const existing = await db.select({ id: gkvDirectory.id }).from(gkvDirectory).limit(1);
  if (existing.length > 0) {
    console.log("GKV directory already seeded, skipping");
    return;
  }

  await db.insert(gkvDirectory).values(gkvEntries);
  console.log(`Seeded ${gkvEntries.length} GKV entries`);
}
