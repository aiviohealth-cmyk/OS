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

export const VoiceDocumentConfirmSchema = z.object({
  overrides: z
    .object({
      leistungskomplexe: z.array(z.string()).optional(),
      vitalzeichen: z.record(z.unknown()).optional(),
      besonderheiten: z.string().optional(),
      medikamentengabe: z.array(z.record(z.unknown())).optional(),
      dauer_minuten: z.number().int().positive().optional(),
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
});

export type VoiceDocumentRequest = z.infer<typeof VoiceDocumentRequestSchema>;
export type VoiceDocumentConfirm = z.infer<typeof VoiceDocumentConfirmSchema>;
export type ComplianceError = z.infer<typeof ComplianceErrorSchema>;
export type StructuredDocument = z.infer<typeof StructuredDocumentSchema>;
