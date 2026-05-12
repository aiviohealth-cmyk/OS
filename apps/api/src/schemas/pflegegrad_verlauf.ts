import { z } from "zod";
import { PflegeGradEnum } from "./stammdaten.js";

// Schema for creating a new Pflegegrad history entry
export const PflegegradVerlaufCreateSchema = z.object({
  pflegeGrad: PflegeGradEnum,
  gueltigAb: z.string().date(),
  gueltigBis: z.string().date().nullable().optional(),
});

// Schema for updating a Pflegegrad history entry
export const PflegegradVerlaufUpdateSchema = PflegegradVerlaufCreateSchema.partial();

// Export types
export type PflegegradVerlaufCreate = z.infer<typeof PflegegradVerlaufCreateSchema>;
export type PflegegradVerlaufUpdate = z.infer<typeof PflegegradVerlaufUpdateSchema>;
