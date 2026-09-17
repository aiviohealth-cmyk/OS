/**
 * Canonical Single Source of Truth for Qualifikationskatalog (NRW and shared).
 * Reference: Handoff Abschnitt 7.5 — Staff Qualifikations-Pills.
 *
 * This file is the authoritative source for all qualification codes, labels,
 * colors, display mappings, and legacy enum conversions across the monorepo.
 *
 * STRUCTURAL SAFETY (GRAAAAAA-14714, GRAAAAAA-14819, GRAAAAAA-15279):
 * 1. The catalog has NO 'PH' code; only 'PH LG1' and 'PH LG2'.
 * 2. 'pflegehilfskraft' maps strictly to 'PH LG1' (matching migration 0145).
 * 3. All qualification codes must satisfy CatalogQualificationCode.
 * 4. Colors and tints are defined here and generated for the frontend — never hardcoded independently.
 */

export type PillColorFamily =
  | "red"
  | "blue"
  | "teal"
  | "gray_dark"
  | "gray"
  | "yellow"
  | "purple"
  | "neutral";

export interface CanonicalQualifikationskatalogEntry {
  readonly code: string;
  readonly langform: string;
  readonly pillColorFamily: PillColorFamily;
  readonly pillTextColor: string;
  readonly pillBgColor: string;
  readonly pillBgTint: string;
  readonly sortOrder: string;
}

export const QUALIFIKATIONSKATALOG_NRW = [
  {
    code: "PPFK",
    langform: "Palliativ Pflegefachkraft",
    pillColorFamily: "red",
    pillTextColor: "#B83A3A",
    pillBgColor: "#7C2727",
    pillBgTint: "rgba(184,58,58,.13)",
    sortOrder: "01",
  },
  {
    code: "PFK",
    langform: "Pflegefachkraft",
    pillColorFamily: "blue",
    pillTextColor: "#3D4FAE",
    pillBgColor: "#2A3878",
    pillBgTint: "rgba(61,79,174,.13)",
    sortOrder: "02",
  },
  {
    code: "PFA LG3",
    langform: "Pflegefachassistenz",
    pillColorFamily: "teal",
    pillTextColor: "#2A8C8C",
    pillBgColor: "#1E6363",
    pillBgTint: "rgba(42,140,140,.13)",
    sortOrder: "03",
  },
  {
    code: "MFA LG3",
    langform: "Medizinische*r Fachangestellte*r",
    pillColorFamily: "teal",
    pillTextColor: "#2A8C8C",
    pillBgColor: "#1E6363",
    pillBgTint: "rgba(42,140,140,.13)",
    sortOrder: "04",
  },
  {
    code: "PH LG1",
    langform: "Pflegehelfer*in (LG1)",
    pillColorFamily: "gray_dark",
    pillTextColor: "#4A5468",
    pillBgColor: "#2F3644",
    pillBgTint: "rgba(74,84,104,.13)",
    sortOrder: "05",
  },
  {
    code: "PH LG2",
    langform: "Pflegehelfer*in (LG2)",
    pillColorFamily: "gray_dark",
    pillTextColor: "#4A5468",
    pillBgColor: "#2F3644",
    pillBgTint: "rgba(74,84,104,.13)",
    sortOrder: "06",
  },
  {
    code: "PA",
    langform: "Pflegeassistenz",
    pillColorFamily: "gray_dark",
    pillTextColor: "#4A5468",
    pillBgColor: "#2F3644",
    pillBgTint: "rgba(74,84,104,.13)",
    sortOrder: "07",
  },
  {
    code: "PK",
    langform: "Pflegekraft",
    pillColorFamily: "gray_dark",
    pillTextColor: "#4A5468",
    pillBgColor: "#2F3644",
    pillBgTint: "rgba(74,84,104,.13)",
    sortOrder: "08",
  },
  {
    code: "HWK",
    langform: "Hauswirtschaftskraft",
    pillColorFamily: "yellow",
    pillTextColor: "#B87A1A",
    pillBgColor: "#7A4F0E",
    pillBgTint: "rgba(184,122,26,.13)",
    sortOrder: "09",
  },
  {
    code: "BK",
    langform: "Betreuungskraft",
    pillColorFamily: "purple",
    pillTextColor: "#A0357A",
    pillBgColor: "#6E2554",
    pillBgTint: "rgba(160,53,122,.13)",
    sortOrder: "10",
  },
  {
    code: "AUS",
    langform: "in Ausbildung",
    pillColorFamily: "gray",
    pillTextColor: "#6B7280",
    pillBgColor: "#374151",
    pillBgTint: "rgba(107,114,128,.13)",
    sortOrder: "11",
  },
  {
    code: "FSJ-BJD",
    langform: "FSJ / BFD",
    pillColorFamily: "gray",
    pillTextColor: "#6B7280",
    pillBgColor: "#374151",
    pillBgTint: "rgba(107,114,128,.13)",
    sortOrder: "12",
  },
  {
    code: "KEINE",
    langform: "Keine Angabe",
    pillColorFamily: "neutral",
    pillTextColor: "#6B7280",
    pillBgColor: "#374151",
    pillBgTint: "rgba(107,114,128,.13)",
    sortOrder: "99",
  },
] as const;

export type CatalogQualificationCode = (typeof QUALIFIKATIONSKATALOG_NRW)[number]["code"];

export const VALID_CATALOG_CODES = QUALIFIKATIONSKATALOG_NRW.map(
  (e) => e.code
) as readonly CatalogQualificationCode[];

export function isValidCatalogCode(code: string): code is CatalogQualificationCode {
  return (VALID_CATALOG_CODES as readonly string[]).includes(code);
}

/**
 * Maps legacy primary_qualification enum values (from before migration 0145)
 * to valid catalog codes.
 *
 * CRITICAL: 'pflegehilfskraft' MUST NEVER map to 'PH'. The catalog has NO 'PH' code;
 * only 'PH LG1' and 'PH LG2'. It maps to 'PH LG1' as the canonical default,
 * exactly matching database migration 0145.
 */
export const LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE: Record<string, CatalogQualificationCode> = {
  pflegefachkraft: "PFK",
  pflegehilfskraft: "PH LG1",
  pflegeassistent: "PA",
  auszubildende: "AUS",
  honorarkraft: "PK",
  sonstige: "KEINE",
} as const;

export type LegacyPrimaryQualification = keyof typeof LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE;

/**
 * Short display codes for multi-word qualification codes on pills.
 * Mockup requires compact codes on pills (e.g. 'PH LG1/2', 'LG3') with full text in tooltip.
 */
export const SHORT_DISPLAY_CODES: Record<string, string> = {
  "PH LG1": "PH LG1/2",
  "PH LG2": "PH LG1/2",
  "PFA LG3": "LG3",
  "MFA LG3": "LG3",
} as const;

export function pillDisplayCode(code: string): string {
  return SHORT_DISPLAY_CODES[code] ?? code;
}

/**
 * Resolves any primary qualification string (legacy enum value or catalog code)
 * to a valid CatalogQualificationCode, or null if unknown/empty.
 */
export function resolveToCatalogCode(
  value: string | undefined | null
): CatalogQualificationCode | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // 1. Check legacy mapping first (e.g. pflegefachkraft -> PFK, pflegehilfskraft -> PH LG1)
  const legacyMapped = LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE[trimmed];
  if (legacyMapped) {
    return legacyMapped;
  }

  // 2. Check if already a valid catalog code
  if (isValidCatalogCode(trimmed)) {
    return trimmed;
  }

  // 3. Known compatibility aliases
  if (trimmed === "FSJ/BJD") return "FSJ-BJD";
  if (trimmed === "PH") return "PH LG1"; // Emergency normalization: bare PH is never allowed

  return null;
}

export interface PillColorConfig {
  textColor: string;
  textColorDark: string;
  bgTint: string;
  langform: string;
}

/**
 * Full color configurations for pills, derived directly from QUALIFIKATIONSKATALOG_NRW.
 * Guaranteed 0% drift against the database seed.
 */
export const CATALOG_PILL_COLORS: Record<string, PillColorConfig> =
  QUALIFIKATIONSKATALOG_NRW.reduce(
    (acc, entry) => {
      acc[entry.code] = {
        textColor: entry.pillTextColor,
        textColorDark: entry.pillBgColor,
        bgTint: entry.pillBgTint,
        langform: entry.langform,
      };
      return acc;
    },
    {
      // Also include compatibility alias for FSJ/BJD
      "FSJ/BJD": {
        textColor: "#6B7280",
        textColorDark: "#374151",
        bgTint: "rgba(107,114,128,.13)",
        langform: "FSJ / BFD",
      },
    } as Record<string, PillColorConfig>
  );
