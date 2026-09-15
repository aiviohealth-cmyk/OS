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

export type PrimaryQualification =
  | "pflegefachkraft"
  | "pflegehilfskraft"
  | "pflegeassistent"
  | "auszubildende"
  | "honorarkraft"
  | "sonstige";

/**
 * Direct 1:1 mapping from primaryQualification enum values to shortcodes.
 * NOT catalog-based — the enum (6 HR role values) and the qualifications
 * catalog (Bundesland-specific SGB XI certificates) are separate domains.
 * TS exhaustiveness via never-check ensures all enum values are covered.
 * null = no shortcode exists for this qualification (correct per spec).
 */
export const PRIMARY_QUAL_TO_SHORTCODE: Record<PrimaryQualification, string | null> = {
  pflegefachkraft: "PPFK",
  pflegehilfskraft: "PH",
  pflegeassistent: null,
  auszubildende: "AUS",
  honorarkraft: null,
  sonstige: null,
};
