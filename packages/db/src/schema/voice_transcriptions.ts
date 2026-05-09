import {
  pgTable,
  text,
  timestamp,
  jsonb,
  pgEnum,
  boolean,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { docEntries } from "./doc_entries.js";
import { staff } from "./staff.js";

export const voiceStatusEnum = pgEnum("voice_status", [
  "PENDING",
  "PROCESSING",
  "DONE",
  "FAILED",
]);

export interface SpeakerSegment {
  speaker: string;
  start: number;
  end: number;
  text: string;
}

export interface AudioProcessingMetadata {
  durationSeconds: number;
  languageCode: string;
  processingTimeSeconds?: number;
  whisperModel: string;
  pipelineVersion: string;
  sampleRate?: number;
}

export const voiceTranscriptions = pgTable("voice_transcriptions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  docEntryId: text("doc_entry_id").references(() => docEntries.id, {
    onDelete: "set null",
  }),
  // "processed-in-memory" for on-device pipeline (audio never stored)
  audioStorageKey: text("audio_storage_key").notNull(),
  rawTranscript: text("raw_transcript"),
  // Caregiver-only filtered transcript (after speaker diarization)
  caregiverTranscript: text("caregiver_transcript"),
  // pyannote.audio / energy-fallback speaker segments
  speakerSegments: jsonb("speaker_segments").$type<SpeakerSegment[]>(),
  // Which SPEAKER_X label is the caregiver
  caregiverSpeaker: text("caregiver_speaker"),
  // AI-extracted structured content
  structuredOutput: jsonb("structured_output").$type<Record<string, unknown>>(),
  // Fall detection flag (Sturz-Erkennung)
  fallDetected: boolean("fall_detected").notNull().default(false),
  // On-device processing metadata (duration, model version, etc.)
  audioProcessingMetadata: jsonb(
    "audio_processing_metadata",
  ).$type<AudioProcessingMetadata>(),
  status: voiceStatusEnum("status").notNull().default("PENDING"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type VoiceTranscription = typeof voiceTranscriptions.$inferSelect;
export type NewVoiceTranscription = typeof voiceTranscriptions.$inferInsert;
