import { z } from "zod";

// Rule IDs matching the detection logic from concept Section 2.4
export const ZusatzleistungRuleIdEnum = z.enum([
  "WOUND_UNPLANNED_BODYPART",
  "TIME_OVERRUN",
  "SHOWER_INSTEAD_PARTIAL",
  "FALL_MENTION",
  "PAIN_MENTION",
]);

export type ZusatzleistungRuleId = z.infer<typeof ZusatzleistungRuleIdEnum>;

// A single detected ⚡-item for the summary screen
export const ZusatzleistungDetectionSchema = z.object({
  ruleId: ZusatzleistungRuleIdEnum,
  // required = mandatory action (e.g. Sturzdoku); suggested = caregiver confirms
  type: z.enum(["required", "suggested"]),
  // Short code used in release payload and precheck
  code: z.string(),
  title: z.string(),
  description: z.string(),
  // Optional LK number to suggest for billing
  lkSuggestion: z.string().optional(),
  // Optional: which doc field must be filled (e.g. 'fall_documentation')
  requiresDocField: z.string().optional(),
});

export type ZusatzleistungDetection = z.infer<
  typeof ZusatzleistungDetectionSchema
>;

// Input for the detection engine (pure, no DB required)
export const DetectionContextSchema = z.object({
  // Caregiver-filtered transcript text (from voice ingest)
  transcript: z.string(),
  // NLP-extracted structured fields
  structuredDoc: z.object({
    leistungskomplexe: z.array(z.string()).optional(),
    besonderheiten: z.string().optional(),
    sturz_erkannt: z.boolean().optional(),
    dauer_minuten: z.number().optional(),
    zusatzleistungen: z.array(z.string()).optional(),
  }),
  // Patient's planned LK numbers from active contract (e.g. ['LK01', 'LK03'])
  plannedLkNumbers: z.array(z.string()),
  // Sum of planned LK time allocations in minutes (for time overrun detection)
  plannedDurationMinutes: z.number().optional(),
  // Actual session duration (from stopped_at - started_at)
  sessionDurationMinutes: z.number().optional(),
});

export type DetectionContext = z.infer<typeof DetectionContextSchema>;

// --- Abrechnung-Precheck ---

export const AbrechnungPrecheckRequestSchema = z.object({
  // Confirmed ⚡-items from the summary screen
  zusatzleistungen: z
    .array(
      z.object({
        code: z.string(),
        description: z.string(),
      }),
    )
    .min(1),
});

export type AbrechnungPrecheckRequest = z.infer<
  typeof AbrechnungPrecheckRequestSchema
>;

export const PrecheckItemStatusEnum = z.enum(["OK", "WARNUNG", "ABGELEHNT"]);
export type PrecheckItemStatus = z.infer<typeof PrecheckItemStatusEnum>;

export const PrecheckItemSchema = z.object({
  code: z.string(),
  description: z.string(),
  status: PrecheckItemStatusEnum,
  // Human-readable reason for the status
  reason: z.string(),
  // Which SGB applies (if determinable)
  sgbType: z.enum(["XI", "V", "documentation_only"]).optional(),
  // Suggested LK number(s) if billable
  suggestedLkNumbers: z.array(z.string()).optional(),
});

export const AbrechnungPrecheckResultSchema = z.object({
  // Overall status is the worst individual status
  overallStatus: PrecheckItemStatusEnum,
  items: z.array(PrecheckItemSchema),
  checkedAt: z.string().datetime(),
  mdkCompliant: z.boolean(),
});

export type PrecheckItem = z.infer<typeof PrecheckItemSchema>;
export type AbrechnungPrecheckResult = z.infer<
  typeof AbrechnungPrecheckResultSchema
>;
