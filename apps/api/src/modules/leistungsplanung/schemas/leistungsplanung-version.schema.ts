import { z } from "zod";

export const createLpVersionSchema = z.object({
  validFrom: z.string().min(1),
  validTo: z.string().optional(),
  notes: z.string().optional(),
  carePlanId: z.string().optional(),
});

export const updateLpVersionSchema = z.object({
  validTo: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["entwurf", "freigegeben", "in_abrechnung"]).optional(),
  blocks: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().min(1),
        zeitfensterStart: z.string().min(1),
        zeitfensterEnd: z.string().min(1),
        reihenfolge: z.number().int().nonnegative().optional(),
        isCustom: z.boolean().optional(),
        einsaetze: z
          .array(
            z.object({
              id: z.string().optional(),
              sgbParagraf: z.string().optional(),
              leistungskomplexId: z.string().optional(),
              wochentagBitmask: z.number().int().min(0).max(127),
              wunschzeit: z.string().optional(),
              wunschzeitTyp: z.enum(["flex", "fix"]).optional(),
              reihenfolge: z.number().int().nonnegative().optional(),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export const createKvSchema = z.object({
  recipientName: z.string().optional(),
  recipientEmail: z.string().email().optional(),
  recipientType: z.enum(["patient", "kontakt", "other"]).optional(),
});

export type CreateLpVersionInput = z.infer<typeof createLpVersionSchema>;
export type UpdateLpVersionInput = z.infer<typeof updateLpVersionSchema>;
export type CreateKvInput = z.infer<typeof createKvSchema>;
