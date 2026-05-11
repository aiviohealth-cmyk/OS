import { z } from "zod";

export const MultiYearKpiSchema = z.object({
  kpi: z.string(),
  years: z.array(
    z.object({
      year: z.number().int().min(2000).max(2100),
      value: z.number().nonnegative(),
    })
  ),
});

export type MultiYearKpi = z.infer<typeof MultiYearKpiSchema>;
