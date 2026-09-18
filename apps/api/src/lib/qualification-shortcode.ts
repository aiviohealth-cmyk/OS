/**
 * Legacy utility for resolving primary qualification shortcodes.
 * Kept for backward compatibility — new code should use QualifikationskatalogService.
 *
 * This is no longer used by the main routes (list-users.ts, me.ts) which now
 * resolve via the DB-backed qualifikationskatalog table directly.
 */

import {
  type CatalogQualificationCode,
  LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE,
  resolveToCatalogCode,
} from "@orai/db";

export type PrimaryQualification =
  | "pflegefachkraft"
  | "pflegehilfskraft"
  | "pflegeassistent"
  | "auszubildende"
  | "honorarkraft"
  | "sonstige";

/**
 * Resolves primary qualification values (legacy enum or catalog code)
 * to a canonical CatalogQualificationCode or null.
 *
 * CRITICAL (GRAAAAAA-14714, GRAAAAAA-14819, GRAAAAAA-15279):
 * 'pflegehilfskraft' resolves to 'PH LG1', NEVER bare 'PH'.
 */
export function resolvePrimaryQualShortcode(
  primaryQual: string | undefined | null
): CatalogQualificationCode | null {
  return resolveToCatalogCode(primaryQual);
}

export { LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE };
