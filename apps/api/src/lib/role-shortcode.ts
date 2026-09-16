/**
 * Central role-to-shortcode mapping (single source of truth for display).
 *
 * Board-confirmed mapping (GRAAAAAA-14794, 2026-09-16):
 * - admin + billing → GF (Geschäftsführung)
 * - coordinator → PDL (Pflegedienstleitung)
 * - caregiver + pflegehilfe → Versorgung (VRS)
 * - readonly → VW (Verwaltung)
 *
 * The DB enum (user_role) stays the RLS/permission source; this is purely
 * the display-normed field, analogous to primaryQualificationShortcode.
 */

export const ROLE_TO_SHORTCODE: Record<string, string> = {
  admin: "GF",
  billing: "GF",
  coordinator: "PDL",
  caregiver: "VRS",
  pflegehilfe: "VRS",
  readonly: "VW",
  super_admin: "GF",
};

export const SHORTCODE_TO_LABEL: Record<string, string> = {
  GF: "Geschäftsführung",
  PDL: "Pflegedienstleitung",
  VRS: "Versorgung",
  VW: "Verwaltung",
};

export function resolveRoleShortcode(role: string): string {
  return ROLE_TO_SHORTCODE[role] ?? "VW";
}

export function resolveRoleLabel(role: string): string {
  const shortcode = resolveRoleShortcode(role);
  return SHORTCODE_TO_LABEL[shortcode] ?? role;
}
