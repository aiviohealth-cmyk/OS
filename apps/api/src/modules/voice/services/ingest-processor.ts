// IngestProcessor: processes a pre-transcribed result from the on-device audio pipeline.
// DSGVO: no audio reaches this service — only structured text from Whisper + pyannote on phone.

import {
  type TenantId,
  createReleasableTenantDb,
  voiceTranscriptions,
  docEntries,
  users,
  eq,
  and,
  sql,
} from "@aivio/db";
import { db } from "@aivio/db";
import { EventsService } from "../../events/service.js";
import { EventTypes } from "../../events/types.js";
import { CAMPAIGN_ID } from "../../../email/voice-documentation-sequence.config.js";
import { NlpProcessor } from "./nlp-processor.js";
import { ComplianceValidator } from "./compliance.js";
import { ZusatzleistungsDetectionService } from "../../zusatzleistungen/services/detection.service.js";
import { loadPlannedLkNumbers } from "../../zusatzleistungen/services/lk-helper.js";
import type { ZusatzleistungDetection } from "../../zusatzleistungen/schemas/index.js";
import type {
  VoiceIngestRequest,
  StructuredDocument,
  ComplianceError,
} from "../schemas/index.js";

const eventsService = new EventsService();
const detectionService = new ZusatzleistungsDetectionService();

export interface IngestResult {
  transcript: string;
  caregiverTranscript: string;
  structured: StructuredDocument;
  fallDetected: boolean;
  compliance: {
    valid: boolean;
    errors: ComplianceError[];
    warnings: ComplianceError[];
  };
  // ⚡ Phase 3: Zusatzleistungs-Erkennungs-Engine results for summary screen
  detectedZusatzleistungen: ZusatzleistungDetection[];
  draftDocumentId: string;
  savedAt: string;
}

export class IngestProcessor {
  private nlp: NlpProcessor;
  private compliance: ComplianceValidator;

  constructor() {
    this.nlp = new NlpProcessor();
    this.compliance = new ComplianceValidator();
  }

  async ingest(
    tenantId: TenantId,
    req: VoiceIngestRequest,
  ): Promise<IngestResult> {
    // Use caregiver-filtered transcript for NLP if available (better signal-to-noise).
    // Falls back to full transcript if diarization wasn't performed.
    const nlpSource = req.caregiverTranscript?.trim() || req.transcript;

    // NLP extraction: Claude + keyword safety net
    const structured = await this.nlp.extractStructuredDoc(nlpSource);

    // Fall detection: trust NLP result (includes keyword safety net)
    const fallDetected = structured.sturz_erkannt === true;

    // Compliance validation (SGB XI NRW rules)
    const validationResult = this.compliance.validate(
      structured,
      req.context.caregiverId,
      req.patientId,
    );

    const { db: tenantDb, release } = createReleasableTenantDb(tenantId);

    let docEntry: { id: string; createdAt: Date | null };
    try {
      // Phase 3: run Zusatzleistungs-Erkennungs-Engine
      const plannedLkNumbers = await loadPlannedLkNumbers(
        tenantDb,
        tenantId,
        req.patientId,
      );
      const detectedZusatzleistungen = detectionService.detect({
        transcript: nlpSource,
        structuredDoc: structured,
        plannedLkNumbers,
      });

      // Create DRAFT doc entry
      const [entry] = await tenantDb
        .insert(docEntries)
        .values({
          tenantId,
          patientId: req.patientId,
          docType: "VISIT_NOTE",
          createdBy: req.context.caregiverId,
          content: {
            source: "voice",
            transcript: req.transcript,
            caregiverTranscript: nlpSource,
            structured,
            visitId: req.visitId ?? null,
            locale: req.context.locale,
            // Note: no audio data stored — DSGVO compliant
            onDevice: true,
            detectedZusatzleistungen,
          },
          status: "DRAFT",
          clientId: null,
        } as any)
        .returning();
      docEntry = entry;

      // Store transcription metadata (speaker segments, fall detection, processing info)
      await tenantDb.insert(voiceTranscriptions).values({
        tenantId,
        docEntryId: docEntry.id,
        audioStorageKey: "on-device-processed",
        rawTranscript: req.transcript,
        caregiverTranscript: nlpSource,
        speakerSegments: req.speakerSegments ?? null,
        caregiverSpeaker: req.caregiverSpeaker ?? null,
        structuredOutput: structured as unknown as Record<string, unknown>,
        fallDetected,
        audioProcessingMetadata: req.audioMetadata ?? null,
        status: validationResult.valid ? "DONE" : "DONE",
        createdBy: req.context.caregiverId,
      } as any);

      // Async: fire activation event on first confirmed voice doc
      this.maybeFireActivationEvent(
        req.context.caregiverId,
        tenantId,
        req.transcript,
      ).catch(() => {});

      return {
        transcript: req.transcript,
        caregiverTranscript: nlpSource,
        structured,
        fallDetected,
        detectedZusatzleistungen,
        compliance: {
          valid: validationResult.valid,
          errors: validationResult.errors,
          warnings: validationResult.warnings,
        },
        draftDocumentId: docEntry.id,
        savedAt: docEntry.createdAt?.toISOString() ?? new Date().toISOString(),
      };
    } finally {
      await release();
    }
  }

  private async maybeFireActivationEvent(
    userId: string,
    tenantId: TenantId,
    transcript: string,
  ): Promise<void> {
    const [countRow] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(docEntries)
      .where(
        and(
          eq(docEntries.tenantId, tenantId),
          eq(docEntries.createdBy, userId),
          eq(docEntries.status, "FINAL"),
          sql`content->>'source' = 'voice'`,
        ),
      );

    if (Number(countRow?.count ?? 0) !== 1) return;

    const [user] = await db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const now = new Date();
    const signupDays = user?.createdAt
      ? Math.floor((now.getTime() - user.createdAt.getTime()) / 86400000)
      : null;

    const wordCount = transcript.split(/\s+/).filter(Boolean).length;

    await eventsService.track({
      eventType: EventTypes.VOICE_DOCUMENTATION_ACTIVATED,
      userId,
      source: "server",
      properties: {
        time_since_signup_days: signupDays,
        first_voice_doc_type: "visit_note",
        words_transcribed: wordCount,
        success: true,
        campaign_id: CAMPAIGN_ID,
        pipeline: "on_device",
      },
    });
  }
}
