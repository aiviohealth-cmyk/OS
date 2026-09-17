/**
 * AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY!
 * Generated from packages/db/src/qualifikationskatalogData.ts by scripts/generate-qualifikationskatalog.mjs.
 * To update, modify packages/db/src/qualifikationskatalogData.ts and run:
 *   node --experimental-strip-types scripts/generate-qualifikationskatalog.mjs
 *
 * SSoT reference: Handoff Abschnitt 7.5 — Staff Qualifikations-Pills
 * Enforced by CI check: scripts/check-qualifikationskatalog.mjs (GRAAAAAA-15279)
 */

export const CATALOG_QUALIFICATION_CODES = [
  "PPFK",
  "PFK",
  "PFA LG3",
  "MFA LG3",
  "PH LG1",
  "PH LG2",
  "PA",
  "PK",
  "HWK",
  "BK",
  "AUS",
  "FSJ-BJD",
  "KEINE",
] as const;

export type CatalogQualificationCode = (typeof CATALOG_QUALIFICATION_CODES)[number];

export interface PillColorConfig {
  textColor: string;
  textColorDark: string;
  bgTint: string;
  langform: string;
}

export const HANDOFF_PILL_COLORS: Record<string, PillColorConfig> = {
  "FSJ/BJD": {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "FSJ / BFD",
  },
  PPFK: {
    textColor: "#B83A3A",
    textColorDark: "#7C2727",
    bgTint: "rgba(184,58,58,.13)",
    langform: "Palliativ Pflegefachkraft",
  },
  PFK: {
    textColor: "#3D4FAE",
    textColorDark: "#2A3878",
    bgTint: "rgba(61,79,174,.13)",
    langform: "Pflegefachkraft",
  },
  "PFA LG3": {
    textColor: "#2A8C8C",
    textColorDark: "#1E6363",
    bgTint: "rgba(42,140,140,.13)",
    langform: "Pflegefachassistenz",
  },
  "MFA LG3": {
    textColor: "#2A8C8C",
    textColorDark: "#1E6363",
    bgTint: "rgba(42,140,140,.13)",
    langform: "Medizinische*r Fachangestellte*r",
  },
  "PH LG1": {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegehelfer*in (LG1)",
  },
  "PH LG2": {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegehelfer*in (LG2)",
  },
  PA: {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegeassistenz",
  },
  PK: {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegekraft",
  },
  HWK: {
    textColor: "#B87A1A",
    textColorDark: "#7A4F0E",
    bgTint: "rgba(184,122,26,.13)",
    langform: "Hauswirtschaftskraft",
  },
  BK: {
    textColor: "#A0357A",
    textColorDark: "#6E2554",
    bgTint: "rgba(160,53,122,.13)",
    langform: "Betreuungskraft",
  },
  AUS: {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "in Ausbildung",
  },
  "FSJ-BJD": {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "FSJ / BFD",
  },
  KEINE: {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "Keine Angabe",
  },
};

export const SHORT_DISPLAY: Record<string, string> = {
  "PH LG1": "PH LG1/2",
  "PH LG2": "PH LG1/2",
  "PFA LG3": "LG3",
  "MFA LG3": "LG3",
};

export function pillDisplayCode(code: string): string {
  return SHORT_DISPLAY[code] ?? code;
}

export const LEGACY_TO_CATALOG_CODE: Record<string, CatalogQualificationCode> = {
  pflegefachkraft: "PFK",
  pflegehilfskraft: "PH LG1",
  pflegeassistent: "PA",
  auszubildende: "AUS",
  honorarkraft: "PK",
  sonstige: "KEINE",
};
