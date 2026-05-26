import { z } from "zod";

export const careTransitionSchema = z.object({
  clientId: z.string().min(1),
  sourceType: z.enum(["hospital", "other_service", "self_care"]),
  sourceName: z.string().optional(),
  sourceContactName: z.string().optional(),
  sourceContactPhone: z.string().optional(),
  sourceContactEmail: z.string().email().optional(),
  targetType: z.enum(["home_care", "assisted_living", "nursing_home"]).default("home_care"),
  transitionDate: z.string().regex(/\d{4}-\d{2}-\d{2}/),
  status: z.enum(["planned", "in_progress", "completed", "cancelled"]).default("planned"),
  reassessment48hRequired: z.boolean().default(false),
  reassessment48hCompleted: z.boolean().default(false),
  reassessment48hDeadline: z
    .string()
    .regex(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/)
    .optional(),
  prescriptionId: z.string().optional(),
  notes: z.string().optional(),
  dischargeSummary: z.record(z.any()).optional(),
});

export const careTransitionUpdateSchema = careTransitionSchema.partial().omit({
  clientId: true,
});
