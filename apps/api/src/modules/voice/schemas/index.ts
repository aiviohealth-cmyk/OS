import { z } from "zod";

export const AudioFormatEnum = z.enum(["webm", "mp4", "wav", "ogg"]);

export const VoiceDocumentRequestSchema = z.object({
  audio: z.string().min(1, "Base64-encoded audio is required"),
  format: AudioFormatEnum.default("webm"),
  mimeType: z.string().default("audio/webm;codecs=opus"),
  patientId: z.string().uuid("Valid patient UUID required"),
  visitId: z.string().uuid().nullable().optional(),
  context: z.object({
    caregiverId: z.string().uuid("Valid caregiver UUID required"),
    facilityId: z.string().uuid().optional(),
    locale: z.string().default("de-DE"),
  }),
});

// Phase 2: on-device pipeline result ingested from phone
export const SpeakerSegmentSchema = z.object({
  speaker: z.string(),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  text: z.string(),
});

export const AudioProcessingMetadataSchema = z.object({
  durationSeconds: z.number().positive(),
  languageCode: z.string().default("de"),
  processingTimeSeconds: z.number().optional(),
  whisperModel: z.string().default("small"),
  pipelineVersion: z.string().default("1.0.0"),
  sampleRate: z.number().optional(),
});

export const VoiceIngestRequestSchema = z.object({
  patientId: z.string().uuid("Valid patient UUID required"),
  visitId: z.string().uuid().nullable().optional(),
  context: z.object({
    caregiverId: z.string().uuid("Valid caregiver UUID required"),
    locale: z.string().default("de-DE"),
  }),
  // Full transcript from Whisper-small (all speakers)
  transcript: z.string().min(1, "Transcript must not be empty"),
  // pyannote.audio / energy-fallback speaker segments
  speakerSegments: z.array(SpeakerSegmentSchema).optional(),
  // Which SPEAKER_X label was identified as the caregiver
  caregiverSpeaker: z.string().optional(),
  // Caregiver-only filtered transcript for NLP extraction
  caregiverTranscript: z.string().optional(),
  audioMetadata: AudioProcessingMetadataSchema.optional(),
});

export const VoiceDocumentConfirmSchema = z.object({
  overrides: z
    .object({
      leistungskomplexe: z.array(z.string()).optional(),
      vitalzeichen: z.record(z.unknown()).optional(),
      besonderheiten: z.string().optional(),
      medikamentengabe: z.array(z.record(z.unknown())).optional(),
      dauer_minuten: z.number().int().positive().optional(),
      sturz_erkannt: z.boolean().optional(),
      blutzucker: z.union([z.string(), z.number()]).optional(),
      zusatzleistungen: z.array(z.string()).optional(),
    })
    .optional(),
});

export const ComplianceErrorSchema = z.object({
  field: z.string(),
  severity: z.enum(["required", "warning", "info"]),
  message: z.string(),
  suggestion: z.string().optional(),
});

export const StructuredDocumentSchema = z.object({
  leistungskomplexe: z.array(z.string()),
  vitalzeichen: z.record(z.unknown()).optional(),
  besonderheiten: z.string().optional(),
  medikamentengabe: z.array(z.record(z.unknown())).optional(),
  dauer_minuten: z.number().int().positive().optional(),
  // Phase 2 additions
  sturz_erkannt: z.boolean().optional(),
  blutzucker: z.union([z.string(), z.number()]).optional(),
  zusatzleistungen: z.array(z.string()).optional(),
});

export type VoiceDocumentRequest = z.infer<typeof VoiceDocumentRequestSchema>;
export type VoiceIngestRequest = z.infer<typeof VoiceIngestRequestSchema>;
export type VoiceDocumentConfirm = z.infer<typeof VoiceDocumentConfirmSchema>;
export type ComplianceError = z.infer<typeof ComplianceErrorSchema>;
export type StructuredDocument = z.infer<typeof StructuredDocumentSchema>;
export type SpeakerSegment = z.infer<typeof SpeakerSegmentSchema>;
export type AudioProcessingMetadata = z.infer<
  typeof AudioProcessingMetadataSchema
>;
