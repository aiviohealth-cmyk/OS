import { z } from "zod";

// ---- SMC-B Antrag ----

export const SmcbAntragCreateSchema = z.object({
  anbieter: z.enum(["d_trust", "medisign"]),
  einrichtungsname: z.string().min(2).max(255),
  ikNummer: z
    .string()
    .regex(/^\d{9}$/, "IK-Nummer muss 9-stellig numerisch sein"),
  ansprechpartnerName: z.string().max(200).optional(),
  ansprechpartnerEmail: z.string().email().optional(),
  ansprechpartnerTelefon: z.string().max(30).optional(),
  notizen: z.string().optional(),
});

export const SmcbAntragUpdateSchema = z.object({
  status: z
    .enum([
      "entwurf",
      "eingereicht",
      "in_bearbeitung",
      "genehmigt",
      "abgelehnt",
      "storniert",
    ])
    .optional(),
  referenzNummer: z.string().max(100).optional(),
  eingereichtAm: z.string().datetime().optional(),
  bescheidAm: z.string().datetime().optional(),
  ablehnungsgrund: z.string().optional(),
  notizen: z.string().optional(),
});

// ---- TI Status ----

export const TiStatusUpdateSchema = z.object({
  smcbInhaber: z.string().max(255).optional(),
  smcbIkNummer: z
    .string()
    .regex(/^\d{9}$/)
    .optional(),
  smcbAusstellerAnbieter: z.string().max(50).optional(),
  smcbAusgestelltAm: z.string().datetime().optional(),
  smcbGueltigBis: z.string().datetime().optional(),
  kimAdresse: z.string().email().optional(),
  onboardingStatus: z
    .enum([
      "not_started",
      "smcb_beantragt",
      "smcb_erteilt",
      "ti_aktiv",
      "suspended",
    ])
    .optional(),
  vzdRegistriert: z.boolean().optional(),
});

// ---- KIM Send ----

export const KimSendSchema = z.object({
  empfaengerKim: z.string().email("Ungültige KIM-Adresse"),
  betreff: z.string().min(1).max(500),
  nachrichtBody: z.string().min(1),
  anhaenge: z
    .array(
      z.object({
        dateiname: z.string(),
        mimeType: z.string(),
        inhaltBase64: z.string(),
      }),
    )
    .optional(),
});

// ---- VZD Lookup ----

export const VzdLookupQuerySchema = z.object({
  ikNummer: z
    .string()
    .regex(/^\d{9}$/, "IK-Nummer muss 9-stellig numerisch sein"),
});

export type SmcbAntragCreate = z.infer<typeof SmcbAntragCreateSchema>;
export type SmcbAntragUpdate = z.infer<typeof SmcbAntragUpdateSchema>;
export type TiStatusUpdate = z.infer<typeof TiStatusUpdateSchema>;
export type KimSend = z.infer<typeof KimSendSchema>;
export type VzdLookupQuery = z.infer<typeof VzdLookupQuerySchema>;
