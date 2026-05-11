import { z } from "zod";

export const AnnualTargetSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  targetKpi: z.string(),
  targetValue: z.number().nonnegative(),
  currentValue: z.number().nonnegative().optional(),
  progress: z.number().min(0).max(100).optional(),
});

export const AnnualTargetUpdateSchema = AnnualTargetSchema.partial().pick({
  currentValue: true,
});

export type AnnualTarget = z.infer<typeof AnnualTargetSchema>;
export type AnnualTargetUpdate = z.infer<typeof AnnualTargetUpdateSchema>;
