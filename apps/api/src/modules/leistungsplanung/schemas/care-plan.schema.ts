import { z } from "zod";

export const CreateCarePlanSchema = z.object({
  patientId: z.string().uuid(),
  sisId: z.string().uuid(),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  validTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  linkedEstimateId: z.string().uuid().optional(),
});

export const UpdateCarePlanSchema = z.object({
  validTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  linkedEstimateId: z.string().uuid().nullable().optional(),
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
  frequenzArt: z
    .enum(["daily", "weekly", "monthly", "per_visit"])
    .default("weekly"),
  frequenzWert: z.number().int().min(1).default(1),
  sgbType: z.enum(["XI", "V", "PRIVAT"]).optional(),
  budgetArt: z.string().optional(),
});

export const UpdateCarePlanItemSchema = CreateCarePlanItemSchema.partial();

export type CreateCarePlan = z.infer<typeof CreateCarePlanSchema>;
export type UpdateCarePlan = z.infer<typeof UpdateCarePlanSchema>;
export type ApprovePlan = z.infer<typeof ApprovePlanSchema>;
export type RevokePlan = z.infer<typeof RevokePlanSchema>;
export type CreateCarePlanItem = z.infer<typeof CreateCarePlanItemSchema>;
export type UpdateCarePlanItem = z.infer<typeof UpdateCarePlanItemSchema>;
