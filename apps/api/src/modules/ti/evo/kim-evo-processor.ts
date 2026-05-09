// Processes inbound KIM messages and extracts eVO FHIR bundles.
// Called after a KIM inbox poll stores new messages in ti_kim_nachrichten.
// Matches patient by KVNR via the contracts table, then persists eVO records.

import { createTenantDb, type TenantId } from "@aivio/db";
import { eq, and, isNull } from "@aivio/db";
import {
  tiKimNachrichten,
  evoVerordnungen,
  patients,
  type TiKimNachricht,
} from "@aivio/db";
import { parseFhirAttachment } from "./fhir-parser.js";

const EVO_MIME_TYPES = new Set(["application/fhir+json", "application/json"]);

// XML MIME types are structurally detectable as eVO but cannot be parsed yet.
// Any message carrying only XML FHIR attachments gets a structured warning log.
const XML_MIME_TYPES = new Set([
  "application/fhir+xml",
  "text/xml",
  "application/xml",
]);

const EVO_SUBJECT_PATTERNS = [
  /eVO/i,
  /elektronische.{0,5}Verordnung/i,
  /Heilmittel/i,
  /Hilfsmittel/i,
  /Verbandsmittel/i,
  /Häusliche.{0,5}Krankenpflege/i,
  /HKP/i,
  /KBV_PR/i,
];

function looksLikeEvoMessage(nachricht: TiKimNachricht): boolean {
  if (EVO_SUBJECT_PATTERNS.some((p) => p.test(nachricht.betreff))) return true;
  const anhaenge =
    (nachricht.anhaenge as Array<{
      mimeType?: string;
      dateiname?: string;
    }> | null) ?? [];
  return anhaenge.some(
    (a) =>
      EVO_MIME_TYPES.has(a.mimeType ?? "") ||
      XML_MIME_TYPES.has(a.mimeType ?? "") ||
      a.dateiname?.endsWith(".json") ||
      a.dateiname?.endsWith(".xml"),
  );
}

type TenantDb = Awaited<ReturnType<typeof createTenantDb>>;

async function findPatientIdByKvnr(
  db: TenantDb,
  tenantId: TenantId,
  versichertenNummer: string,
): Promise<string | null> {
  const rows = await db
    .select({ id: patients.id })
    .from(patients)
    .where(
      and(
        eq(patients.tenantId, tenantId),
        eq(patients.versichertenNummer, versichertenNummer),
      ),
    )
    .limit(1);
  return rows[0]?.id ?? null;
}

export interface EvoProcessResult {
  nachrichtId: string;
  evoId: string | null;
  skipped: boolean;
  reason?: string;
}

/**
 * Process a single inbound KIM message and create an eVO record if it
 * contains a valid FHIR prescription attachment.
 *
 * @param nachricht - Loaded KIM message record from DB
 * @param attachmentPayloads - Map of s3Key → raw content (base64 or JSON string)
 * @param _db - Optional pre-created DB connection; created internally if omitted
 */
export async function processKimNachrichtForEvo(
  tenantId: TenantId,
  nachricht: TiKimNachricht,
  attachmentPayloads: Map<string, string>,
  _db?: TenantDb,
): Promise<EvoProcessResult> {
  if (!looksLikeEvoMessage(nachricht)) {
    return {
      nachrichtId: nachricht.id,
      evoId: null,
      skipped: true,
      reason: "not_evo",
    };
  }

  const db = _db ?? (await createTenantDb(tenantId));

  const existing = await db
    .select({ id: evoVerordnungen.id })
    .from(evoVerordnungen)
    .where(eq(evoVerordnungen.kimNachrichtId, nachricht.id))
    .limit(1);

  if (existing.length > 0) {
    return {
      nachrichtId: nachricht.id,
      evoId: existing[0].id,
      skipped: true,
      reason: "already_processed",
    };
  }

  const anhaenge =
    (nachricht.anhaenge as Array<{
      dateiname?: string;
      mimeType?: string;
      s3Key?: string;
    }> | null) ?? [];

  let hasXmlAttachment = false;

  for (const anhang of anhaenge) {
    const mimeType = anhang.mimeType ?? "";

    // XML FHIR parsing is not yet supported. Log a structured warning so ops
    // can identify practices that send XML before the July 2026 deadline.
    if (
      XML_MIME_TYPES.has(mimeType) ||
      (!mimeType && anhang.dateiname?.endsWith(".xml"))
    ) {
      console.warn(
        JSON.stringify({
          event: "evo_xml_attachment_skipped",
          tenantId,
          nachrichtId: nachricht.id,
          mimeType: mimeType || null,
          dateiname: anhang.dateiname ?? null,
          msg: "XML FHIR attachment received; XML parsing not yet supported",
        }),
      );
      hasXmlAttachment = true;
      continue;
    }

    const payload = anhang.s3Key
      ? attachmentPayloads.get(anhang.s3Key)
      : undefined;
    if (!payload) continue;

    const parsed = parseFhirAttachment(payload, mimeType || "application/json");
    if (!parsed) continue;

    let patientId: string | null = null;
    if (parsed.versichertenNummer) {
      patientId = await findPatientIdByKvnr(
        db,
        tenantId,
        parsed.versichertenNummer,
      );
    }

    let fhirJson: unknown = null;
    try {
      const raw = payload.trimStart().startsWith("{")
        ? payload
        : Buffer.from(payload, "base64").toString("utf-8");
      fhirJson = JSON.parse(raw);
    } catch {
      // non-JSON attachment — store null
    }

    const [inserted] = await db
      .insert(evoVerordnungen)
      .values({
        tenantId,
        patientId: patientId ?? undefined,
        kimNachrichtId: nachricht.id,
        verordnungstyp: parsed.verordnungstyp,
        status: "eingegangen",
        fhirBundleId: parsed.fhirBundleId ?? undefined,
        fhirProfile: parsed.fhirProfile ?? undefined,
        ausstelldatum: parsed.ausstelldatum ?? undefined,
        gueltigBis: parsed.gueltigBis ?? undefined,
        versichertenNummer: parsed.versichertenNummer ?? undefined,
        arztLanr: parsed.arztLanr ?? undefined,
        arztName: parsed.arztName ?? undefined,
        arztBsnr: parsed.arztBsnr ?? undefined,
        fhirRawJson: fhirJson,
      } as any)
      .returning({ id: evoVerordnungen.id });

    return { nachrichtId: nachricht.id, evoId: inserted.id, skipped: false };
  }

  // Fallback: inline FHIR in message body
  if (nachricht.nachrichtBody.trimStart().startsWith("{")) {
    const parsed = parseFhirAttachment(
      nachricht.nachrichtBody,
      "application/json",
    );
    if (parsed) {
      let patientId: string | null = null;
      if (parsed.versichertenNummer) {
        patientId = await findPatientIdByKvnr(
          db,
          tenantId,
          parsed.versichertenNummer,
        );
      }

      let fhirJson: unknown = null;
      try {
        fhirJson = JSON.parse(nachricht.nachrichtBody);
      } catch {
        // ignore
      }

      const [inserted] = await db
        .insert(evoVerordnungen)
        .values({
          tenantId,
          patientId: patientId ?? undefined,
          kimNachrichtId: nachricht.id,
          verordnungstyp: parsed.verordnungstyp,
          status: "eingegangen",
          fhirBundleId: parsed.fhirBundleId ?? undefined,
          fhirProfile: parsed.fhirProfile ?? undefined,
          ausstelldatum: parsed.ausstelldatum ?? undefined,
          gueltigBis: parsed.gueltigBis ?? undefined,
          versichertenNummer: parsed.versichertenNummer ?? undefined,
          arztLanr: parsed.arztLanr ?? undefined,
          arztName: parsed.arztName ?? undefined,
          arztBsnr: parsed.arztBsnr ?? undefined,
          fhirRawJson: fhirJson,
        } as any)
        .returning({ id: evoVerordnungen.id });

      return { nachrichtId: nachricht.id, evoId: inserted.id, skipped: false };
    }
  }

  return {
    nachrichtId: nachricht.id,
    evoId: null,
    skipped: true,
    reason: hasXmlAttachment
      ? "xml_fhir_not_supported"
      : "no_parseable_fhir_attachment",
  };
}

/**
 * Process all unread inbound KIM messages for a tenant, extracting eVOs.
 * Attachment payloads (s3Key → content) must be supplied by the caller.
 */
export async function processInboundKimMessagesForEvo(
  tenantId: TenantId,
  attachmentPayloads: Map<string, string>,
): Promise<EvoProcessResult[]> {
  const db = await createTenantDb(tenantId);
  const unread = await db
    .select()
    .from(tiKimNachrichten)
    .where(
      and(
        eq(tiKimNachrichten.tenantId, tenantId),
        eq(tiKimNachrichten.richtung, "inbound"),
        isNull(tiKimNachrichten.gelesenAm),
      ),
    );

  const results: EvoProcessResult[] = [];
  for (const nachricht of unread) {
    const result = await processKimNachrichtForEvo(
      tenantId,
      nachricht,
      attachmentPayloads,
      db,
    );
    results.push(result);
  }
  return results;
}
