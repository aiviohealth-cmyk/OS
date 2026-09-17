/**
 * Legacy utility for resolving primary qualification shortcodes.
 * Kept for backward compatibility — new code should use QualifikationskatalogService.
 *
 * This is no longer used by the main routes (list-users.ts, me.ts) which now
 * resolve via the DB-backed qualifikationskatalog table directly.
 */

export type PrimaryQualification =
  | "pflegefachkraft"
  | "pflegehilfskraft"
  | "pflegeassistent"
  | "auszubildende"
  | "honorarkraft"
  | "sonstige";

const LEGACY_TO_CODE: Record<string, string | null> = {
  pflegefachkraft: "PFK",
  pflegehilfskraft: "PH",
  pflegeassistent: "PA",
  auszubildende: "AUS",
  honorarkraft: "PK",
  sonstige: null,
};

/**
 * @deprecated Use QualifikationskatalogService.resolveByStaffPrimaryQualification() instead.
 * Returns a catalog code (e.g. "PFK", "PH", "PA") or null for legacy enum values.
 * For "PH" returns "PH" (not the full "PH LG1"/"PH LG2" — use DB service for that).
 */
export function resolvePrimaryQualShortcode(primaryQual: string | undefined | null): string | null {
  if (!primaryQual) return null;
  // If it's already a catalog code, return as-is
  if (!Object.hasOwn(LEGACY_TO_CODE, primaryQual)) return primaryQual;
  return LEGACY_TO_CODE[primaryQual] ?? null;
}
