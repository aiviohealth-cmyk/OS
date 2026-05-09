import { z } from "zod";

// Enums
export const PflegeGradEnum = z.enum([
  "pg0", // Beantragt
  "pg1",
  "pg2",
  "pg3",
  "pg4",
  "pg5",
]);

export const PatientStatusEnum = z.enum(["active", "inactive", "deceased"]);

export const SgbTypeEnum = z.enum(["XI", "V", "privat"]);

export const EmploymentTypeEnum = z.enum([
  "vollzeit",
  "teilzeit",
  "minijob",
  "freelance",
]);

export const StaffStatusEnum = z.enum(["active", "inactive", "on_leave"]);

export const KostentraegerTypeEnum = z.enum([
  "pflegekasse",
  "krankenversicherung",
  "sozialhilfe",
  "privat",
]);

export const VertreterTypEnum = z.enum([
  "betreuer",
  "vorsorgevollmacht",
  "elternteil",
  "keine",
]);

export const KostentraegerTypEnum = z.enum([
  "gkv",
  "pkv",
  "beihilfe",
  "selbstzahler",
]);

export const KassengruppeEnum = z.enum([
  "aok",
  "bkk",
  "ersatzkasse",
  "ikk",
  "sonstige",
]);

// MDK QPR Ambulant — Pflegesituation enums (GRAAAAAA-1040)
export const MobilitaetEnum = z.enum([
  "selbststaendig",
  "eingeschraenkt",
  "abhaengig",
  "bettlaegerig",
]);

export const HygienebedarfEnum = z.enum([
  "keine_besonderheiten",
  "kontaktisolation",
  "troepfchenisolation",
  "vollschutz",
]);

export const ErnaehrungsformEnum = z.enum([
  "normal",
  "sonde",
  "partiell",
  "parenteral",
]);

export const KommunikationEnum = z.enum([
  "uneingeschraenkt",
  "eingeschraenkt",
  "nonverbal",
]);

export const KognitiverStatusEnum = z.enum([
  "orientiert",
  "leicht_eingeschraenkt",
  "mittel_eingeschraenkt",
  "schwer_eingeschraenkt",
]);

export const SturzrisikoEnum = z.enum(["niedrig", "mittel", "hoch"]);

export const DekubitusrisikoEnum = z.enum([
  "kein",
  "niedrig",
  "mittel",
  "hoch",
]);

export const ContractStatusEnum = z.enum(["active", "suspended", "terminated"]);

export const FrequencyEnum = z.enum(["daily", "weekly", "as_needed"]);

// Patient Schemas
export const PatientCreateSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: z.string().date(), // YYYY-MM-DD
  gender: z.enum(["male", "female", "other"]).optional(),
  pflegeGrad: PflegeGradEnum,
  pflegeGradSince: z.string().date().optional(),
  kostentraegerId: z.string().uuid(),
  versichertenNummer: z.string().max(30).optional(),
  street: z.string().min(1).max(255),
  houseNumber: z.string().min(1).max(20),
  postalCode: z.string().min(5).max(10),
  city: z.string().min(1).max(100),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      relationship: z.string().optional(),
    })
    .optional(),
  notes: z.string().optional(),
  lat: z.number().int().optional(), // microdegrees
  lng: z.number().int().optional(),
  consentGivenAt: z.string().datetime().optional(),
  // Hausarzt-Block (SGB V §37)
  hausarztName: z.string().max(255).optional(),
  hausarztAdresse: z.string().max(255).optional(),
  hausarztTelefon: z.string().max(30).optional(),
  hausarztFax: z.string().max(30).optional(),
  lanr: z.string().max(9).optional(),
  // Rechtliche Vertretung
  rechtlicherVertreterName: z.string().max(255).optional(),
  rechtlicherVertreterTelefon: z.string().max(30).optional(),
  vertreterTyp: VertreterTypEnum.optional(),
  bevollmaechtigterName: z.string().max(255).nullable().optional(),
  bevollmaechtigterTelefon: z.string().max(30).nullable().optional(),
  betreuungsbeschlussReferenz: z.string().max(100).nullable().optional(),
  // Abrechnung / Versicherung
  kostentraegerTyp: KostentraegerTypEnum.optional(),
  kassengruppe: KassengruppeEnum.nullable().optional(),
  zuzahlungsbefreiung: z.boolean().optional(),
  zuzahlungsbefreiungBis: z.string().date().nullable().optional(),
  genehmigungsNummer: z.string().max(50).nullable().optional(),
  genehmigteStundenProWoche: z
    .number()
    .min(0)
    .max(999.99)
    .nullable()
    .optional(),
  // Identität / DSGVO (DTA §302)
  versichertenGruppenSchluessel: z.string().max(20).nullable().optional(),
  bewertungsinstanz: z.string().max(100).nullable().optional(),
  // MDK QPR Ambulant — Diagnosen & Medizin (GRAAAAAA-1040)
  icdCodes: z
    .array(
      z.object({
        code: z.string().max(10),
        bezeichnung: z.string().max(255),
        datum: z.string().date().optional(),
        typ: z.enum(["haupt", "neben"]),
      }),
    )
    .nullable()
    .optional(),
  allergien: z
    .array(
      z.object({
        allergen: z.string().max(255),
        schweregrad: z.enum(["mild", "moderat", "schwer"]),
        reaktion: z.string().max(500),
      }),
    )
    .nullable()
    .optional(),
  kontraindikationen: z.string().nullable().optional(),
  medikamente: z
    .array(
      z.object({
        name: z.string().max(255),
        wirkstoff: z.string().max(255).optional(),
        dosis: z.string().max(100),
        einnahme: z.string().max(255),
      }),
    )
    .nullable()
    .optional(),
  // MDK QPR Ambulant — Pflegesituation / Versorgungslage
  mobilitaet: MobilitaetEnum.nullable().optional(),
  hilfsmittel: z
    .array(
      z.object({
        bezeichnung: z.string().max(255),
        hilfsmittelnummer: z.string().max(50).optional(),
      }),
    )
    .nullable()
    .optional(),
  hygienebedarf: HygienebedarfEnum.nullable().optional(),
  ernaehrungsform: ErnaehrungsformEnum.nullable().optional(),
  schluckstoerung: z.boolean().nullable().optional(),
  kommunikation: KommunikationEnum.nullable().optional(),
  kognitiverStatus: KognitiverStatusEnum.nullable().optional(),
  sturzrisiko: SturzrisikoEnum.nullable().optional(),
  dekubitusrisiko: DekubitusrisikoEnum.nullable().optional(),
  // MDK QPR Ambulant — Erweiterte Rechtliche Vertretung
  vorsorgevollmachtDatum: z.string().date().nullable().optional(),
  patientenverfuegungVorhanden: z.boolean().nullable().optional(),
  patientenverfuegungDatum: z.string().date().nullable().optional(),
  betreuungsgerichtBez: z.string().max(255).nullable().optional(),
  betreuungsgerichtAz: z.string().max(100).nullable().optional(),
  naechsterAngehoerigeName: z.string().max(255).nullable().optional(),
});

export const PatientUpdateSchema = PatientCreateSchema.partial();

export type PatientCreate = z.infer<typeof PatientCreateSchema>;
export type PatientUpdate = z.infer<typeof PatientUpdateSchema>;

// Kostentraeger Schemas
export const KostentraegerCreateSchema = z.object({
  name: z.string().min(1).max(255),
  ikNummer: z.string().length(9).optional(),
  type: KostentraegerTypeEnum,
  address: z
    .object({
      street: z.string().optional(),
      houseNumber: z.string().optional(),
      postalCode: z.string().optional(),
      city: z.string().optional(),
    })
    .optional(),
  contact: z
    .object({
      phone: z.string().optional(),
      email: z.string().optional(),
      contactPerson: z.string().optional(),
    })
    .optional(),
});

export const KostentraegerUpdateSchema = KostentraegerCreateSchema.partial();

export type KostentraegerCreate = z.infer<typeof KostentraegerCreateSchema>;
export type KostentraegerUpdate = z.infer<typeof KostentraegerUpdateSchema>;

// Staff Schemas
export const StaffCreateSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: z.string().date().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  street: z.string().max(255).optional(),
  houseNumber: z.string().max(20).optional(),
  postalCode: z.string().max(10).optional(),
  city: z.string().max(100).optional(),
  qualifications: z.array(z.string()).optional().default([]),
  employmentType: EmploymentTypeEnum.default("teilzeit"),
  weeklyHours: z.number().min(0).max(60).optional(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  availability: z
    .record(
      z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
      z.array(
        z.object({
          start: z.string(), // HH:mm
          end: z.string(), // HH:mm
        }),
      ),
    )
    .optional(),
});

export const StaffUpdateSchema = StaffCreateSchema.partial();

export type StaffCreate = z.infer<typeof StaffCreateSchema>;
export type StaffUpdate = z.infer<typeof StaffUpdateSchema>;

// Contract Schemas
export const ContractCreateSchema = z.object({
  patientId: z.string().uuid(),
  kostentraegerId: z.string().uuid(),
  contractNumber: z.string().min(1).max(50),
  sgbType: SgbTypeEnum,
  bundesland: z.string().max(50).default("NRW"),
  startDate: z.string().date(),
  endDate: z.string().date().optional(),
  documentUrl: z.string().url().optional(),
});

export const ContractUpdateSchema = ContractCreateSchema.partial();

export type ContractCreate = z.infer<typeof ContractCreateSchema>;
export type ContractUpdate = z.infer<typeof ContractUpdateSchema>;

// Contract Leistungen Schemas
export const ContractLeistungCreateSchema = z.object({
  leistungskomplexId: z.string().uuid(),
  frequency: FrequencyEnum,
  unitsPerWeek: z.number().int().min(1).optional(),
  priceCents: z.number().int().min(0).optional(),
  validFrom: z.string().date(),
  validUntil: z.string().date().optional(),
});

export const ContractLeistungUpdateSchema =
  ContractLeistungCreateSchema.partial();

export type ContractLeistungCreate = z.infer<
  typeof ContractLeistungCreateSchema
>;
export type ContractLeistungUpdate = z.infer<
  typeof ContractLeistungUpdateSchema
>;

// Pagination & Filter Schemas
export const PaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(50),
});

export const PatientFilterSchema = z.object({
  search: z.string().optional(),
  status: PatientStatusEnum.optional(),
  pflegeGrad: PflegeGradEnum.optional(),
  kostentraegerId: z.string().uuid().optional(),
});

// Response Schemas
export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string()).optional(),
  }),
});

export const ListResponseSchema = z.object({
  data: z.array(z.unknown()),
  meta: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
  }),
});
