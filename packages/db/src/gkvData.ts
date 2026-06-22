// Static GKV (Gesetzliche Krankenversicherung) reference data with IK numbers

export interface GkvEntry {
  name: string;
  shortName?: string;
  ikNummer: string;
  type: string;
}

export interface GkvStats {
  total: number;
  byType: Record<string, number>;
  withIkNummer: number;
}

const GKV_DATA: GkvEntry[] = [
  { name: "Techniker Krankenkasse", shortName: "TK", ikNummer: "101575519", type: "TK" },
  { name: "Barmer", ikNummer: "260400397", type: "Barmer" },
  { name: "DAK-Gesundheit", ikNummer: "260600352", type: "DAK" },
  {
    name: "KKH – Kaufmännische Krankenkasse",
    shortName: "KKH",
    ikNummer: "260900782",
    type: "KKH",
  },
  { name: "HEK – Hanseatische Krankenkasse", shortName: "HEK", ikNummer: "260101220", type: "HEK" },
  { name: "AOK Bayern", ikNummer: "108310400", type: "AOK" },
  { name: "AOK Rheinland/Hamburg", ikNummer: "104940005", type: "AOK" },
  { name: "AOK NordWest", ikNummer: "103411401", type: "AOK" },
  { name: "AOK Nordost", ikNummer: "100900201", type: "AOK" },
  { name: "AOK Baden-Württemberg", ikNummer: "107815762", type: "AOK" },
  { name: "AOK Hessen", ikNummer: "105113524", type: "AOK" },
  { name: "AOK Niedersachsen", ikNummer: "102113499", type: "AOK" },
  { name: "AOK PLUS", ikNummer: "107799005", type: "AOK" },
  { name: "BIG direkt gesund", ikNummer: "260326822", type: "BIG" },
  { name: "hkk – Handelskrankenkasse", shortName: "hkk", ikNummer: "261800001", type: "hkk" },
  { name: "IKK Classic", ikNummer: "261101220", type: "IKK" },
  { name: "IKK Südwest", ikNummer: "260700466", type: "IKK" },
  { name: "BKK VBU", ikNummer: "104940078", type: "BKK" },
  { name: "mhplus BKK", ikNummer: "260400214", type: "BKK" },
  { name: "Siemens BKK", ikNummer: "108826469", type: "BKK" },
];

export function getGkvList(): GkvEntry[] {
  return GKV_DATA;
}

export function getGkvByIkNummer(ikNummer: string): GkvEntry | undefined {
  return GKV_DATA.find((gkv) => gkv.ikNummer === ikNummer);
}

export function getGkvByType(type: string): GkvEntry[] {
  return GKV_DATA.filter((gkv) => gkv.type === type);
}

export function validateIkNummer(ikNummer: string): boolean {
  return /^\d{9}$/.test(ikNummer);
}

export function getGkvStats(): GkvStats {
  const byType: Record<string, number> = {};
  let withIkNummer = 0;

  for (const gkv of GKV_DATA) {
    byType[gkv.type] = (byType[gkv.type] ?? 0) + 1;
    if (gkv.ikNummer) {
      withIkNummer++;
    }
  }

  return {
    total: GKV_DATA.length,
    byType,
    withIkNummer,
  };
}
