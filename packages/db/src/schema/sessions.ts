import {
  pgTable,
  text,
  timestamp,
  doublePrecision,
  boolean,
  pgEnum,
  jsonb,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tours } from "./tours.js";
import { docEntries } from "./doc_entries.js";

export const sessionStatusEnum = pgEnum("session_status", [
  "active",
  "stopped",
  "released",
  "synced",
]);

export const sessionEndReasonEnum = pgEnum("session_end_reason", [
  "geofence_exit",
  "manual",
]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  tourId: text("tour_id").references(() => tours.id, { onDelete: "set null" }),
  docEntryId: text("doc_entry_id").references(() => docEntries.id, {
    onDelete: "set null",
  }),
  status: sessionStatusEnum("status").notNull().default("active"),
  geofenceTrigger: boolean("geofence_trigger").notNull().default(false),
  startLat: doublePrecision("start_lat"),
  startLng: doublePrecision("start_lng"),
  endReason: sessionEndReasonEnum("end_reason"),
  stoppedAt: timestamp("stopped_at", { withTimezone: true }),
  releasedAt: timestamp("released_at", { withTimezone: true }),
  // Structured fields written on release
  releaseData: jsonb("release_data").$type<SessionReleaseData>(),
  // Idempotency key for offline sync
  sessionLocalId: varchar("session_local_id", { length: 64 }).unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export interface SessionReleaseData {
  vitalSigns?: Record<string, unknown>;
  completedLeistungen?: string[];
  pflegebericht?: string;
  zusatzleistungen?: Array<{
    code: string;
    description: string;
    confirmed: boolean;
  }>;
  // Items not completed (active denial by caregiver)
  uncompletedLeistungen?: Array<{ code: string; reason?: string }>;
}

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

// Transcription chunks uploaded from phone during / after session
export const sessionTranscriptionChunks = pgTable(
  "session_transcription_chunks",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    // NLP-extracted structured content (no raw audio, DSGVO-compliant)
    extractedVitalSigns: jsonb("extracted_vital_signs").$type<
      Record<string, unknown>
    >(),
    extractedLeistungen: jsonb("extracted_leistungen").$type<string[]>(),
    extractedZusatzleistungen: jsonb("extracted_zusatzleistungen").$type<
      Array<{ code: string; description: string }>
    >(),
    rawText: text("raw_text"),
    chunkIndex: text("chunk_index").notNull().default("0"),
    clientTimestamp: timestamp("client_timestamp", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export type SessionTranscriptionChunk =
  typeof sessionTranscriptionChunks.$inferSelect;
export type NewSessionTranscriptionChunk =
  typeof sessionTranscriptionChunks.$inferInsert;
