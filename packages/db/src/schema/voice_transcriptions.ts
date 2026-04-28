import {
  pgTable,
  text,
  timestamp,
  jsonb,
  pgEnum,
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

// Voice transcriptions (Phase 2 preparation)
export const voiceTranscriptions = pgTable("voice_transcriptions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  docEntryId: text("doc_entry_id").references(() => docEntries.id, {
    onDelete: "set null",
  }),
  // S3/Object Storage key for audio file
  audioStorageKey: text("audio_storage_key").notNull(),
  rawTranscript: text("raw_transcript"),
  // AI-extracted structured content
  structuredOutput: jsonb("structured_output").$type<Record<string, unknown>>(),
  status: voiceStatusEnum("status").notNull().default("PENDING"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VoiceTranscription = typeof voiceTranscriptions.$inferSelect;
export type NewVoiceTranscription = typeof voiceTranscriptions.$inferInsert;
