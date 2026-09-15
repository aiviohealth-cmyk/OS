export type PrimaryQualification =
  | "pflegefachkraft"
  | "pflegehilfskraft"
  | "pflegeassistent"
  | "auszubildende"
  | "honorarkraft"
  | "sonstige";

export const PRIMARY_QUAL_TO_SHORTCODE: Record<PrimaryQualification, string | null> = {
  pflegefachkraft: "PPFK",
  pflegehilfskraft: "PH",
  pflegeassistent: null,
  auszubildende: "AUS",
  honorarkraft: null,
  sonstige: null,
};

export function resolvePrimaryQualShortcode(primaryQual: string | undefined | null): string | null {
  if (!primaryQual) return null;
  return PRIMARY_QUAL_TO_SHORTCODE[primaryQual as PrimaryQualification] ?? null;
}
