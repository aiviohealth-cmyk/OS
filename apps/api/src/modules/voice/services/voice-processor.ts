// Orchestrates the full voice-to-doc pipeline:
// 1. STT (faster-whisper sidecar) → transcript
// 2. NLP (Claude) → structured doc fields
// 3. Compliance validator (SGB XI NRW)
// 4. Persist draft via doc-entries service (Doku-Modul Phase 1)

import {
  type TenantId,
  createTenantDb,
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

const eventsService = new EventsService();
import { SttClient } from "./stt-client.js";
import { NlpProcessor } from "./nlp-processor.js";
import { ComplianceValidator } from "./compliance.js";
import type {
  VoiceDocumentRequest,
  StructuredDocument,
  ComplianceError,
} from "../schemas/index.js";

export interface VoiceDocumentResult {
  transcript: string;
  structured: StructuredDocument;
  compliance: {
    valid: boolean;
    errors: ComplianceError[];
    warnings: ComplianceError[];
  };
  draftDocumentId: string;
  savedAt: string;
}

export class VoiceProcessor {
  private stt: SttClient;
  private nlp: NlpProcessor;
  private compliance: ComplianceValidator;

  constructor() {
    this.stt = new SttClient();
    this.nlp = new NlpProcessor();
    this.compliance = new ComplianceValidator();
  }

  async process(
    tenantId: TenantId,
    req: VoiceDocumentRequest
  ): Promise<VoiceDocumentResult> {
    // Step 1: STT — transcript from audio (in-memory, audio never stored)
    const sttResult = await this.stt.transcribe(
      req.audio,
      req.format,
      req.context.locale
    );

    // Step 2: Claude NLP — transcript → structured doc fields
    const structured = await this.nlp.extractStructuredDoc(sttResult.text);

    // Step 3: Compliance validator
    const validationResult = this.compliance.validate(
      structured,
      req.context.caregiverId,
      req.patientId
    );

    // Step 4: Persist draft doc entry + transcription record
    const db = await createTenantDb(tenantId);

    // Create doc entry (DRAFT) via Doku-Modul schema
    const [docEntry] = await db
      .insert(docEntries)
      .values({
        tenantId,
        patientId: req.patientId,
        docType: "VISIT_NOTE",
        createdBy: req.context.caregiverId,
        content: {
          source: "voice",
          transcript: sttResult.text,
          structured,
          visitId: req.visitId ?? null,
          locale: req.context.locale,
        },
        status: "DRAFT",
        clientId: null,
      } as any)
      .returning();

    // Track the voice transcription metadata (no audio stored)
    await db.insert(voiceTranscriptions).values({
      tenantId,
      docEntryId: docEntry.id,
      audioStorageKey: "processed-in-memory",
      rawTranscript: sttResult.text,
      structuredOutput: structured as unknown as Record<string, unknown>,
      status: validationResult.valid ? "DONE" : "DONE",
      createdBy: req.context.caregiverId,
    } as any);

    return {
      transcript: sttResult.text,
      structured,
      compliance: {
        valid: validationResult.valid,
        errors: validationResult.errors,
        warnings: validationResult.warnings,
      },
      draftDocumentId: docEntry.id,
      savedAt: docEntry.createdAt?.toISOString() ?? new Date().toISOString(),
    };
  }

  async getDraft(tenantId: TenantId, draftId: string) {
    const db = await createTenantDb(tenantId);

    const entry = await db.query.docEntries.findFirst({
      where: and(
        eq(docEntries.id, draftId),
        eq(docEntries.tenantId, tenantId)
      ),
    });

    if (!entry) return null;

    const transcription = await db.query.voiceTranscriptions.findFirst({
      where: and(
        eq(voiceTranscriptions.docEntryId, draftId),
        eq(voiceTranscriptions.tenantId, tenantId)
      ),
    });

    return { entry, transcription };
  }

  async confirmDraft(
    tenantId: TenantId,
    draftId: string,
    confirmedBy: string,
    overrides?: Partial<StructuredDocument>
  ) {
    const db = await createTenantDb(tenantId);

    const existing = await db.query.docEntries.findFirst({
      where: and(
        eq(docEntries.id, draftId),
        eq(docEntries.tenantId, tenantId)
      ),
    });

    if (!existing) throw new Error("Draft not found");
    if (existing.status !== "DRAFT") {
      throw new Error(`Cannot confirm entry with status ${existing.status}`);
    }

    const currentContent = existing.content as Record<string, unknown>;
    const mergedStructured = overrides
      ? { ...(currentContent["structured"] as object ?? {}), ...overrides }
      : currentContent["structured"];

    const [confirmed] = await db
      .update(docEntries)
      .set({
        status: "FINAL",
        signedBy: confirmedBy,
        signedAt: new Date(),
        content: {
          ...currentContent,
          structured: mergedStructured,
        },
        updatedAt: new Date(),
      } as any)
      .where(
        and(eq(docEntries.id, draftId), eq(docEntries.tenantId, tenantId))
      )
      .returning();

    // Fire voice_documentation_activated on first-ever confirmed voice doc for this user.
    this.maybeFireActivationEvent(confirmedBy, tenantId, currentContent).catch(() => {});

    return confirmed;
  }

  private async maybeFireActivationEvent(
    userId: string,
    tenantId: TenantId,
    content: Record<string, unknown>
  ): Promise<void> {
    // Count previously confirmed voice docs for this user (exclude the one just confirmed)
    const [countRow] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(docEntries)
      .where(
        and(
          eq(docEntries.tenantId, tenantId),
          eq(docEntries.createdBy, userId),
          eq(docEntries.status, "FINAL"),
          sql`content->>'source' = 'voice'`
        )
      );

    // Only fire if this is (now) exactly the first confirmed voice doc
    if (Number(countRow?.count ?? 0) !== 1) return;

    // Resolve user signup date for time_since_signup_days
    const [user] = await db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const now = new Date();
    const signupDays = user?.createdAt
      ? Math.floor((now.getTime() - user.createdAt.getTime()) / 86400000)
      : null;

    const transcript: string = (content["transcript"] as string | undefined) ?? "";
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
      },
    });
  }
}
