import { z } from "zod";

const PlanSourceEnum = z.enum([
  "sis",
  "hkp_verordnung",
  "pflegevertrag",
  "kostenvoranschlag",
  "manuell",
]);

export const CreateCarePlanSchema = z
  .object({
    patientId: z.string().uuid(),
    sisId: z.string().uuid().optional(),
    hkpVerordnungId: z.string().uuid().optional(),
    pflegevertragId: z.string().uuid().optional(),
    kostenvoranschlagId: z.string().uuid().optional(),
    validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    validTo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    linkedEstimateId: z.string().uuid().optional(),
    planSource: PlanSourceEnum.optional().default("sis"),
    manualReason: z.string().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.planSource === "sis" && !data.sisId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "sisId is required when planSource is 'sis'",
        path: ["sisId"],
      });
    }
    if (data.planSource === "hkp_verordnung" && !data.hkpVerordnungId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "hkpVerordnungId is required when planSource is 'hkp_verordnung'",
        path: ["hkpVerordnungId"],
      });
    }
    if (data.planSource === "pflegevertrag" && !data.pflegevertragId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "pflegevertragId is required when planSource is 'pflegevertrag'",
        path: ["pflegevertragId"],
      });
    }
    if (data.planSource === "kostenvoranschlag" && !data.kostenvoranschlagId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "kostenvoranschlagId is required when planSource is 'kostenvoranschlag'",
        path: ["kostenvoranschlagId"],
      });
    }
    if (data.planSource === "manuell" && !data.manualReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "manualReason is required when planSource is 'manuell'",
        path: ["manualReason"],
      });
    }
  });

export const UpdateCarePlanSchema = z.object({
  validTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  linkedEstimateId: z.string().uuid().nullable().optional(),
  planSource: PlanSourceEnum.optional(),
});

export const ApprovePlanSchema = z.object({
  freigabeNote: z.string().max(1000).optional(),
});

export const RevokePlanSchema = z.object({
  reason: z.string().min(1).max(500),
});

const WochentageSchema = z.array(z.number().int().min(1).max(7)).default([]);

export const CreateCarePlanItemSchema = z.object({
  leistungskomplexId: z.string().uuid().optional(),
  description: z.string().min(1).max(500),
  frequency: z.record(z.unknown()).optional(),
  responsibleQualification: z.string().optional(),
  sortOrder: z.number().int().default(0),
  notes: z.string().optional(),
  wochentage: WochentageSchema.optional(),
  zeitfensterVon: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  zeitfensterBis: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  frequenzArt: z.enum(["daily", "weekly", "monthly", "per_visit"]).default("weekly"),
  frequenzWert: z.number().int().min(1).default(1),
  sgbType: z.enum(["XI", "V", "PRIVAT"]).optional(),
  budgetArt: z.string().optional(),
});

export const SgbVBehandlungspflegeSchema = z.object({
  diagnosis: z.string().min(1).max(100),
  durationWeeks: z.number().int().min(1).max(52),
  frequencyPerWeek: z.number().int().min(1).max(7),
  careLevel: z.enum(["1", "2", "3", "4", "5"]),
});

export const UpdateCarePlanItemSchema = CreateCarePlanItemSchema.partial();

export type CreateCarePlan = z.infer<typeof CreateCarePlanSchema>;
export type UpdateCarePlan = z.infer<typeof UpdateCarePlanSchema>;
export type ApprovePlan = z.infer<typeof ApprovePlanSchema>;
export type RevokePlan = z.infer<typeof RevokePlanSchema>;
export type CreateCarePlanItem = z.infer<typeof CreateCarePlanItemSchema>;
export type UpdateCarePlanItem = z.infer<typeof UpdateCarePlanItemSchema>;
export type PlanSource = z.infer<typeof PlanSourceEnum>;
