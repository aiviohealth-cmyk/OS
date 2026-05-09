// FHIR parser for KBV eVO bundles received via KIM.
// Supports KBV_PR_ERP_Bundle variants for Hilfsmittel, Heilmittel,
// Verbandsmittel, and HKP (§37 SGB V) prescriptions.
// Input is a parsed FHIR JSON object (already decoded from base64 KIM attachment).

export type EvoVerordnungstyp =
  | "hilfsmittel"
  | "heilmittel"
  | "verbandsmittel"
  | "hkp";

export interface ParsedEvo {
  fhirBundleId: string | null;
  fhirProfile: string | null;
  verordnungstyp: EvoVerordnungstyp;
  ausstelldatum: Date | null;
  gueltigBis: Date | null;
  versichertenNummer: string | null; // KVNR — used to match our patient record
  arztLanr: string | null;
  arztName: string | null;
  arztBsnr: string | null;
}

// KBV profile URL fragments used to detect prescription type
const PROFILE_MAP: Array<{ fragment: string; typ: EvoVerordnungstyp }> = [
  { fragment: "KBV_PR_MIO_HKP", typ: "hkp" },
  { fragment: "KBV_PR_MIO_HM", typ: "hilfsmittel" },
  { fragment: "KBV_PR_MIO_Heilmittel", typ: "heilmittel" },
  { fragment: "KBV_PR_MIO_Verbandsmittel", typ: "verbandsmittel" },
  // Generic ERP bundle fallback — inspect Composition.category for type
  { fragment: "KBV_PR_ERP_Bundle", typ: "hilfsmittel" },
];

// FHIR resource types extracted from Bundle.entry[]
type FhirEntry = { resource?: FhirResource };
type FhirResource = {
  resourceType: string;
  id?: string;
  meta?: { profile?: string[] };
  date?: string;
  type?: { coding?: Array<{ code?: string }> };
  category?: Array<{ coding?: Array<{ code?: string; system?: string }> }>;
  identifier?: Array<{
    type?: { coding?: Array<{ code?: string; system?: string }> };
    value?: string;
    system?: string;
  }>;
  name?: Array<{
    family?: string;
    given?: string[];
    text?: string;
  }>;
  extension?: Array<{
    url?: string;
    valueDate?: string;
    valueDateTime?: string;
    valuePeriod?: { end?: string };
  }>;
  authoredOn?: string;
  occurrenceTiming?: { repeat?: { boundsPeriod?: { end?: string } } };
  occurrencePeriod?: { end?: string };
};

function detectVerordnungstyp(
  profile: string | null,
  composition: FhirResource | null,
): EvoVerordnungstyp {
  if (profile) {
    for (const { fragment, typ } of PROFILE_MAP) {
      if (profile.includes(fragment)) {
        // For generic ERP bundle, refine via Composition.category
        if (fragment === "KBV_PR_ERP_Bundle" && composition) {
          return detectTypFromComposition(composition) ?? typ;
        }
        return typ;
      }
    }
  }
  if (composition) {
    return detectTypFromComposition(composition) ?? "hilfsmittel";
  }
  return "hilfsmittel";
}

function detectTypFromComposition(c: FhirResource): EvoVerordnungstyp | null {
  const categories = c.category ?? [];
  for (const cat of categories) {
    for (const coding of cat.coding ?? []) {
      const code = coding.code?.toLowerCase() ?? "";
      if (code.includes("hkp") || code === "37") return "hkp";
      if (code.includes("heilmittel")) return "heilmittel";
      if (code.includes("verbandsmittel")) return "verbandsmittel";
      if (code.includes("hilfsmittel")) return "hilfsmittel";
    }
  }
  return null;
}

function extractKvnr(patient: FhirResource): string | null {
  for (const id of patient.identifier ?? []) {
    const codes = id.type?.coding ?? [];
    const isGkvPkv = codes.some(
      (c) => c.code === "GKV" || c.code === "PKV" || c.code === "KVK",
    );
    const isVersichertenNummer =
      id.system?.includes("gkv.kvid-10") ||
      id.system?.includes("pkv.kvid-10") ||
      id.system?.includes("versichertenId");
    if ((isGkvPkv || isVersichertenNummer) && id.value) {
      return id.value;
    }
  }
  // Fallback: first identifier with a 10-char alpha-numeric value (KVNR pattern)
  for (const id of patient.identifier ?? []) {
    if (id.value && /^[A-Z][0-9]{9}$/.test(id.value)) {
      return id.value;
    }
  }
  return null;
}

function extractLanr(practitioner: FhirResource): string | null {
  for (const id of practitioner.identifier ?? []) {
    const codes = id.type?.coding ?? [];
    const isLanr = codes.some((c) => c.code === "LANR" || c.code === "lanr");
    if (isLanr && id.value) return id.value;
    if (id.system?.includes("lanr") && id.value) return id.value;
  }
  return null;
}

function extractBsnr(practitioner: FhirResource): string | null {
  for (const id of practitioner.identifier ?? []) {
    const codes = id.type?.coding ?? [];
    const isBsnr = codes.some((c) => c.code === "BSNR" || c.code === "bsnr");
    if (isBsnr && id.value) return id.value;
    if (id.system?.includes("bsnr") && id.value) return id.value;
  }
  return null;
}

function extractArztName(practitioner: FhirResource): string | null {
  const names = practitioner.name ?? [];
  if (names.length === 0) return null;
  const n = names[0];
  if (n.text) return n.text;
  const given = (n.given ?? []).join(" ");
  return [given, n.family].filter(Boolean).join(" ") || null;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function extractGueltigBis(
  entries: FhirEntry[],
  composition: FhirResource | null,
): Date | null {
  // Check Composition.extension for validity period
  if (composition) {
    for (const ext of composition.extension ?? []) {
      if (
        ext.url?.includes("validityPeriod") ||
        ext.url?.includes("gueltigkeitsdauer")
      ) {
        if (ext.valuePeriod?.end) return parseDate(ext.valuePeriod.end);
      }
    }
  }
  // Check ServiceRequest/MedicationRequest for occurrence period
  for (const entry of entries) {
    const r = entry.resource;
    if (!r) continue;
    if (
      r.resourceType === "ServiceRequest" ||
      r.resourceType === "MedicationRequest"
    ) {
      if (r.occurrencePeriod?.end) return parseDate(r.occurrencePeriod.end);
      if (r.occurrenceTiming?.repeat?.boundsPeriod?.end)
        return parseDate(r.occurrenceTiming.repeat.boundsPeriod.end);
    }
  }
  return null;
}

/**
 * Parse a FHIR Bundle JSON object received as a KIM attachment.
 * Returns null if the input is not a recognisable KBV eVO bundle.
 */
export function parseFhirEvoBundle(bundle: unknown): ParsedEvo | null {
  if (
    typeof bundle !== "object" ||
    bundle === null ||
    (bundle as { resourceType?: string }).resourceType !== "Bundle"
  ) {
    return null;
  }

  const b = bundle as {
    id?: string;
    meta?: { profile?: string[] };
    entry?: FhirEntry[];
  };

  const entries: FhirEntry[] = b.entry ?? [];
  const profile = (b.meta?.profile ?? [])[0] ?? null;

  // Only process document bundles from known KBV profiles
  const isKnownProfile =
    profile !== null &&
    (profile.includes("kbv.de") || profile.includes("gematik.de"));
  if (!isKnownProfile && entries.length === 0) return null;

  // Index resources by type
  let composition: FhirResource | null = null;
  let patient: FhirResource | null = null;
  let practitioner: FhirResource | null = null;
  let ausstelldatum: Date | null = null;

  for (const entry of entries) {
    const r = entry.resource;
    if (!r) continue;
    if (r.resourceType === "Composition" && !composition) {
      composition = r;
      ausstelldatum = parseDate(r.date);
    }
    if (r.resourceType === "Patient" && !patient) patient = r;
    if (r.resourceType === "Practitioner" && !practitioner) practitioner = r;
  }

  // Fallback: extract date from ServiceRequest/MedicationRequest.authoredOn
  if (!ausstelldatum) {
    for (const entry of entries) {
      const r = entry.resource;
      if (!r) continue;
      if (
        r.resourceType === "ServiceRequest" ||
        r.resourceType === "MedicationRequest"
      ) {
        ausstelldatum = parseDate(r.authoredOn);
        if (ausstelldatum) break;
      }
    }
  }

  return {
    fhirBundleId: b.id ?? null,
    fhirProfile: profile,
    verordnungstyp: detectVerordnungstyp(profile, composition),
    ausstelldatum,
    gueltigBis: extractGueltigBis(entries, composition),
    versichertenNummer: patient ? extractKvnr(patient) : null,
    arztLanr: practitioner ? extractLanr(practitioner) : null,
    arztName: practitioner ? extractArztName(practitioner) : null,
    arztBsnr: practitioner ? extractBsnr(practitioner) : null,
  };
}

/**
 * Decode and parse a FHIR bundle from a KIM attachment.
 * Handles both raw JSON strings and base64-encoded JSON content.
 * Returns null on parse failure.
 */
export function parseFhirAttachment(
  content: string,
  mimeType: string,
): ParsedEvo | null {
  try {
    let jsonStr = content;

    // base64-encoded content (standard KIM MIME attachment)
    if (!mimeType.includes("json") && !content.trimStart().startsWith("{")) {
      const decoded = Buffer.from(content, "base64").toString("utf-8");
      jsonStr = decoded.trimStart().startsWith("{") ? decoded : content;
    }

    const parsed = JSON.parse(jsonStr);
    return parseFhirEvoBundle(parsed);
  } catch {
    return null;
  }
}
