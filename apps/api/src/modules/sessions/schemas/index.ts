import { z } from "zod";

export const SessionStartSchema = z.object({
  patientId: z.string().min(1),
  tourId: z.string().optional(),
  geofenceTrigger: z.boolean().default(false),
  startLat: z.number().optional(),
  startLng: z.number().optional(),
  // Idempotency key for offline-first clients
  sessionLocalId: z.string().max(64).optional(),
});

export const SessionStopSchema = z.object({
  endReason: z.enum(["geofence_exit", "manual"]),
});

export const SessionTranscriptionSchema = z.object({
  rawText: z.string().optional(),
  extractedVitalSigns: z.record(z.unknown()).optional(),
  extractedLeistungen: z.array(z.string()).optional(),
  extractedZusatzleistungen: z
    .array(z.object({ code: z.string(), description: z.string() }))
    .optional(),
  chunkIndex: z.number().int().min(0).default(0),
  clientTimestamp: z.string().datetime().optional(),
});

const ZusatzleistungSchema = z.object({
  code: z.string(),
  description: z.string(),
  confirmed: z.boolean(),
});

const UncompletedLeistungSchema = z.object({
  code: z.string(),
  reason: z.string().optional(),
});

export const SessionReleaseSchema = z.object({
  vitalSigns: z.record(z.unknown()).optional(),
  completedLeistungen: z.array(z.string()).optional(),
  pflegebericht: z.string().optional(),
  zusatzleistungen: z.array(ZusatzleistungSchema).optional(),
  uncompletedLeistungen: z.array(UncompletedLeistungSchema).optional(),
});

// Offline sync: client sends array of local sessions
export const OfflineSessionItemSchema = z.object({
  sessionLocalId: z.string().max(64),
  patientId: z.string().min(1),
  tourId: z.string().optional(),
  geofenceTrigger: z.boolean().default(false),
  startLat: z.number().optional(),
  startLng: z.number().optional(),
  startedAt: z.string().datetime(),
  stoppedAt: z.string().datetime().optional(),
  endReason: z.enum(["geofence_exit", "manual"]).optional(),
  transcriptionChunks: z.array(SessionTranscriptionSchema).optional(),
  releaseData: SessionReleaseSchema.optional(),
  status: z.enum(["active", "stopped", "released"]).default("stopped"),
});

export const SessionSyncSchema = z.object({
  sessions: z.array(OfflineSessionItemSchema).min(1).max(100),
});

export type SessionStart = z.infer<typeof SessionStartSchema>;
export type SessionStop = z.infer<typeof SessionStopSchema>;
export type SessionTranscription = z.infer<typeof SessionTranscriptionSchema>;
export type SessionRelease = z.infer<typeof SessionReleaseSchema>;
export type SessionSync = z.infer<typeof SessionSyncSchema>;
export type OfflineSessionItem = z.infer<typeof OfflineSessionItemSchema>;
