const BUNDESLAND_MAP: Record<string, string> = {
  NRW: "NW",
  HES: "HE",
  BAY: "BY",
  SAC: "SN",
  ANH: "ST",
  BAD: "BW",
  NDS: "NI",
  THU: "TH",
  BRG: "BB",
  MEP: "MV",
  RPF: "RP",
  SAAR: "SL",
  SH: "SH",
  HH: "HH",
  HB: "HB",
  BE: "BE",
};

export function normalizeBundeslandCode(raw: string): string {
  const upper = raw.toUpperCase();
  return BUNDESLAND_MAP[upper] || raw;
}

export const PRIMARY_QUAL_TO_CATALOG_NAME: Record<string, string> = {
  pflegefachkraft: "Examinierte Pflegefachkraft",
  pflegehilfskraft: "Pflegehilfskraft",
  auszubildende: "Auszubildende Pflege",
};
