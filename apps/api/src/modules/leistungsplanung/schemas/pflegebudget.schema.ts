import { z } from "zod";

export const BudgetItemSchema = z.object({
  art: z.enum([
    "pflegegeld",
    "sachleistung",
    "entlastungsbetrag",
    "behandlungspflege",
  ]),
  gesamtCents: z.number(),
  verplantCents: z.number(),
  verbrauchtCents: z.number(),
  restCents: z.number(),
  ueberschritten: z.boolean(),
});

export const BudgetOverviewSchema = z.object({
  patient: z.object({ id: z.string(), pflegeGrad: z.number() }),
  monat: z.string(), // 'YYYY-MM'
  budgets: z.array(BudgetItemSchema),
});

export type BudgetItem = z.infer<typeof BudgetItemSchema>;
export type BudgetOverview = z.infer<typeof BudgetOverviewSchema>;
