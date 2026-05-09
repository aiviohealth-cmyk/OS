import { z } from "zod";

export const ParseQrSchema = z.object({
  qrPayload: z.string().min(1),
});

export const CreateVerordnungSchema = z.object({
  verordnungArt: z.enum(["HKP", "KG", "VO", "REHA", "SONSTIGES"]),
  ausstellungsDatum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gueltigVon: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  gueltigBis: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  arztName: z.string().optional(),
  arztLanr: z.string().optional(),
  arztBsnr: z.string().optional(),
  diagnoseIcd: z.array(z.string()).default([]),
  leistungen: z
    .array(
      z.object({
        code: z.string(),
        beschreibung: z.string(),
        menge: z.number(),
      }),
    )
    .default([]),
  storeQrRaw: z.boolean().default(false),
  qrRaw: z.string().optional(),
});

export const UpdateVerordnungSchema = z.object({
  gueltigBis: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  status: z.enum(["active", "expired", "cancelled"]).optional(),
  arztName: z.string().optional(),
  diagnoseIcd: z.array(z.string()).optional(),
  leistungen: z
    .array(
      z.object({
        code: z.string(),
        beschreibung: z.string(),
        menge: z.number(),
      }),
    )
    .optional(),
});

export const ParsedVerordnungSchema = z.object({
  verordnungArt: z.enum(["HKP", "KG", "VO", "REHA", "SONSTIGES"]),
  ausstellungsDatum: z.string(),
  gueltigVon: z.string().optional(),
  gueltigBis: z.string().optional(),
  arztName: z.string().optional(),
  arztLanr: z.string().optional(),
  arztBsnr: z.string().optional(),
  diagnoseIcd: z.array(z.string()).default([]),
  leistungen: z
    .array(
      z.object({
        code: z.string(),
        beschreibung: z.string(),
        menge: z.number(),
      }),
    )
    .default([]),
  patientVorname: z.string().optional(),
  patientNachname: z.string().optional(),
  patientGeburtsdatum: z.string().optional(),
  patientVersichertennummer: z.string().optional(),
  parseFormat: z.enum(["fhir_r4", "bm8_datamatrix", "plaintext"]),
});

export type ParseQr = z.infer<typeof ParseQrSchema>;
export type CreateVerordnung = z.infer<typeof CreateVerordnungSchema>;
export type UpdateVerordnung = z.infer<typeof UpdateVerordnungSchema>;
export type ParsedVerordnung = z.infer<typeof ParsedVerordnungSchema>;
