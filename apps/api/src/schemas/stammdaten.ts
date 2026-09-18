import { z } from "zod";

export const TiGatewayProviderEnum = z.enum(["rise", "famedly", "akquinet", "eigener"]);

export function validateIkNumber(ik: string): boolean {
  if (!/^\d{9}$/.test(ik)) return false;
  const weights = [2, 1, 2, 1, 2, 1, 2, 1] as const;
  const digits = ik.split("").map(Number);
  const sum = weights.reduce((acc, w, i) => {
    const d = digits[i]!;
    const product = d * w;
    return acc + (product > 9 ? product - 9 : product);
  }, 0);
  const checkDigit = digits[8]!;
  return (10 - (sum % 10)) % 10 === checkDigit;
}

const ikNumberSchema = z
  .string()
  .length(9, { message: "IK-Nummer muss genau 9 Ziffern haben" })
  .regex(/^\d{9}$/, { message: "IK-Nummer muss 9-stellig numerisch sein" })
  .refine((val) => validateIkNumber(val), { message: "IK-Nummer Prüfziffer ist ungültig" });

const kimAddressSchema = z.string().regex(/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.kim\.telematik$/, {
  message: "KIM-Adresse muss auf .kim.telematik enden",
});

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

export const EmploymentTypeEnum = z.enum(["vollzeit", "teilzeit", "minijob", "freelance"]);

export const StaffStatusEnum = z.enum(["active", "inactive", "on_leave"]);

export const SalutationEnum = z.enum(["herr", "frau", "divers", "keine_angabe"]);

export const TaxClassEnum = z.enum(["1", "2", "3", "4", "5", "6"]);

export const ReligiousAffiliationEnum = z.enum([
  "none",
  "roman_catholic",
  "protestant",
  "jewish",
  "islamic",
  "free_church",
  "other",
]);

export const KostentraegerTypeEnum = z.enum([
  "pflegekasse",
  "krankenversicherung",
  "sozialhilfe",
  "privat",
]);

export const ContractStatusEnum = z.enum(["active", "suspended", "terminated"]);

export const FrequencyEnum = z.enum(["daily", "weekly", "as_needed"]);

const MedikamentSchema = z.object({
  name: z.string(),
  staerke: z.string().optional(),
  darreichungsform: z.string().optional(),
  dosierungMorgens: z.string().optional(),
  dosierungMittags: z.string().optional(),
  dosierungAbends: z.string().optional(),
  dosierungNachts: z.string().optional(),
  einnahmehinweis: z.string().optional(),
});

const VerordnungMetaSchema = z.object({
  leistungen: z.array(z.string()).optional(),
  von: z.string().optional(),
  bis: z.string().optional(),
  arzt: z.string().optional(),
  praxis: z.string().optional(),
});

// Patient Schemas
export const PatientContactCreateSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  relationship: z.enum(["family", "friend", "legal_guardian", "doctor", "other"]),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  isPrimary: z.boolean().optional().default(false),
  notes: z.string().optional(),
  // Adresse
  street: z.string().max(255).optional(),
  postalCode: z.string().max(10).optional(),
  city: z.string().max(100).optional(),
  // Marker-Felder
  isEmergencyContact: z.boolean().optional().default(false),
  isLegalGuardian: z.boolean().optional().default(false),
  hasPowerOfAttorney: z.boolean().optional().default(false),
  isBillingRecipient: z.boolean().optional().default(false),
  consentGivenAt: z.string().datetime().optional(),
});

export const PatientContactUpdateSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  relationship: z.enum(["family", "friend", "legal_guardian", "doctor", "other"]).optional(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().optional().nullable(),
  isPrimary: z.boolean().optional(),
  notes: z.string().optional().nullable(),
  street: z.string().max(255).optional().nullable(),
  postalCode: z.string().max(10).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  isEmergencyContact: z.boolean().optional(),
  isLegalGuardian: z.boolean().optional(),
  hasPowerOfAttorney: z.boolean().optional(),
  isBillingRecipient: z.boolean().optional(),
  consentGivenAt: z.string().datetime().optional().nullable(),
});

export type PatientContactCreate = z.infer<typeof PatientContactCreateSchema>;
export type PatientContactUpdate = z.infer<typeof PatientContactUpdateSchema>;

export const PatientCreateSchema = z
  .object({
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    dateOfBirth: z.string().date(), // YYYY-MM-DD
    gender: z.enum(["male", "female", "other"]).optional(),
    salutation: SalutationEnum.optional(),
    pflegeGrad: PflegeGradEnum,
    pflegeGradSince: z.string().date().optional(),
    // Either kostentraegerId (UUID) or krankenkasse (name for QR/NFC intake lookup)
    kostentraegerId: z.string().uuid().optional(),
    krankenkasse: z.string().max(255).optional(),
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
    diagnosen: z.array(z.unknown()).optional(),
    schluesselNummer: z.string().optional(),
    sprachPraeferenz: z.string().optional(),
    besuchsHinweise: z.string().optional(),
    lat: z.number().int().optional(), // microdegrees
    lng: z.number().int().optional(),
    consentGivenAt: z.string().datetime().optional(),
    versorgungsbeginn: z.string().date().optional(),
    versorgungsende: z.string().date().optional(),
    spokenLanguages: z.array(z.string()).optional().default([]),
    kostentraegerSelbstanteil: z.boolean().optional().default(false),
    // QR-Intake: Verordnung
    icdDiagnosen: z.array(z.string()).optional(),
    verordnung: VerordnungMetaSchema.optional(),
    // QR-Intake: Medikationsplan (AMTS)
    medikamente: z.array(MedikamentSchema).optional(),
  })
  .refine((d) => d.kostentraegerId || d.krankenkasse, {
    message: "Either kostentraegerId or krankenkasse must be provided",
    path: ["kostentraegerId"],
  });

export const PatientUpdateSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  dateOfBirth: z.string().date().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  salutation: SalutationEnum.optional(),
  pflegeGrad: PflegeGradEnum.optional(),
  pflegeGradSince: z.string().date().optional(),
  kostentraegerId: z.string().uuid().optional(),
  krankenkasse: z.string().max(255).optional(),
  versichertenNummer: z.string().max(30).optional(),
  street: z.string().min(1).max(255).optional(),
  houseNumber: z.string().min(1).max(20).optional(),
  postalCode: z.string().min(5).max(10).optional(),
  city: z.string().min(1).max(100).optional(),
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
  diagnosen: z.array(z.unknown()).optional(),
  schluesselNummer: z.string().optional(),
  sprachPraeferenz: z.string().optional(),
  besuchsHinweise: z.string().optional(),
  lat: z.number().int().optional(),
  lng: z.number().int().optional(),
  consentGivenAt: z.string().datetime().optional(),
  versorgungsbeginn: z.string().date().optional(),
  versorgungsende: z.string().date().optional(),
  spokenLanguages: z.array(z.string()).optional().default([]),
  kostentraegerSelbstanteil: z.boolean().optional().default(false),
  icdDiagnosen: z.array(z.string()).optional(),
  verordnung: VerordnungMetaSchema.optional(),
  medikamente: z.array(MedikamentSchema).optional(),
});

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

export const KostentraegerFromGkvSchema = z.object({
  gkvDirectoryId: z.string().uuid(),
});

export type KostentraegerCreate = z.infer<typeof KostentraegerCreateSchema>;
export type KostentraegerUpdate = z.infer<typeof KostentraegerUpdateSchema>;
export type KostentraegerFromGkv = z.infer<typeof KostentraegerFromGkvSchema>;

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
        })
      )
    )
    .optional(),
  // Person data (Personaldaten)
  salutation: SalutationEnum.optional(),
  mobilePhone: z.string().max(20).optional(),
  handzeichen: z.string().max(3).optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      relationship: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  // Payroll / Lohnbuchhaltung
  taxId: z.string().max(20).optional(),
  socialSecurityNumber: z.string().max(30).optional(),
  taxClass: TaxClassEnum.optional(),
  religiousAffiliation: ReligiousAffiliationEnum.optional(),
  healthInsurance: z.string().max(100).optional(),
  iban: z.string().max(34).optional(),
  bic: z.string().max(11).optional(),
  grossSalaryCents: z.number().int().min(0).optional(),
  hourlyRate: z.number().min(0).max(999999.9999).optional(),
  costCenter: z.string().max(50).optional(),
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

export const ContractLeistungUpdateSchema = ContractLeistungCreateSchema.partial();

export type ContractLeistungCreate = z.infer<typeof ContractLeistungCreateSchema>;
export type ContractLeistungUpdate = z.infer<typeof ContractLeistungUpdateSchema>;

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
  subTenantId: z.string().uuid().optional(),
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

// Fahrzeuge Schemas
export const FahrzeugCreateSchema = z.object({
  marke: z.string().min(1),
  modell: z.string().min(1),
  kennzeichen: z.string().min(1),
  sitze: z.number().int().min(1).max(20),
  elektro: z.boolean(),
});

export const FahrzeugUpdateSchema = FahrzeugCreateSchema.partial();

export type FahrzeugCreate = z.infer<typeof FahrzeugCreateSchema>;
export type FahrzeugUpdate = z.infer<typeof FahrzeugUpdateSchema>;

// Patient Assessment Schemas
export const PatientAssessmentTypeEnum = z.enum(["barthel", "nrs", "braden"]);

export const BarthelScoresSchema = z.object({
  essen: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  bad: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  koerperpflege: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  ankleiden: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  stuhlkontrolle: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  harnkontrolle: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  toilette: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  transfer: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  mobilitaet: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
  treppensteigen: z
    .number()
    .int()
    .refine((v) => [0, 5, 10, 15].includes(v)),
});

export const NrsScoresSchema = z.object({
  score: z.number().int().min(0).max(10),
  lokalisierung: z.string(),
  charakter: z.string(),
});

export const BradenScoresSchema = z.object({
  sensorik: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
  feuchtigkeit: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
  aktivitaet: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
  mobilitaet: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
  ernaehrung: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
  reibung: z
    .number()
    .int()
    .refine((v) => [1, 2, 3, 4].includes(v)),
});

export const PatientAssessmentCreateSchema = z.object({
  assessmentType: PatientAssessmentTypeEnum,
  assessmentDatum: z.string().date().optional(),
  scoresDetail: z.union([BarthelScoresSchema, NrsScoresSchema, BradenScoresSchema]),
  bewertetVon: z.string().uuid().optional(),
  notizen: z.string().optional(),
});

export const PatientAssessmentListQuerySchema = z.object({
  type: PatientAssessmentTypeEnum.optional(),
});

export type PatientAssessmentCreate = z.infer<typeof PatientAssessmentCreateSchema>;
export type PatientAssessmentType = z.infer<typeof PatientAssessmentTypeEnum>;

// Doctor Schemas
export const DoctorCreateSchema = z.object({
  lanr: z.string().optional(),
  nachname: z.string().min(1),
  vorname: z.string().nullable().optional().default(""),
  titel: z.string().nullable().optional().default(""),
  fachgebiet: z.string().optional(),
  praxisName: z.string().optional().nullable(),
  strasse: z.string().optional(),
  plz: z.string().optional(),
  ort: z.string().optional(),
  telefon: z.string().optional(),
  fax: z.string().optional(),
  bsnr: z.string().optional(),
  centralDirectoryId: z.string().uuid().optional(),
});

export const DoctorUpdateSchema = DoctorCreateSchema.partial();

export const PatientDoctorAssignSchema = z.object({
  doctorId: z.string().uuid(),
  isHausarzt: z.boolean().optional(),
  gueltigVon: z.string().date().optional(),
  gueltigBis: z.string().date().optional(),
});

export const PatientDoctorUpdateSchema = z.object({
  isHausarzt: z.boolean().optional(),
  gueltigVon: z.string().date().optional(),
  gueltigBis: z.string().date().optional(),
});

export type DoctorCreate = z.infer<typeof DoctorCreateSchema>;
export type DoctorUpdate = z.infer<typeof DoctorUpdateSchema>;
export type PatientDoctorAssign = z.infer<typeof PatientDoctorAssignSchema>;
export type PatientDoctorUpdate = z.infer<typeof PatientDoctorUpdateSchema>;

// Equipment Checklist Schemas
export const EquipmentTypeEnum = z.enum([
  "wheelchair",
  "walker",
  "bed",
  "commode",
  "shower_chair",
  "hospital_bed",
  "oxygen_equipment",
  "suction_equipment",
  "other",
]);

export const EquipmentStatusEnum = z.enum(["present", "applied", "missing"]);

export const EquipmentChecklistItemSchema = z.object({
  equipmentType: EquipmentTypeEnum,
  status: EquipmentStatusEnum,
  notes: z.string().optional(),
});

export const EquipmentChecklistUpdateSchema = z.object({
  equipmentType: EquipmentTypeEnum.optional(),
  status: EquipmentStatusEnum.optional(),
  notes: z.string().optional(),
});

export type EquipmentChecklistItem = z.infer<typeof EquipmentChecklistItemSchema>;
export type EquipmentChecklistUpdate = z.infer<typeof EquipmentChecklistUpdateSchema>;

export const TenantTiConnectivitySchema = z.object({
  ikNummer: z.string().nullable().optional(),
  kimAddress: z.string().nullable().optional(),
  tiGatewayProvider: TiGatewayProviderEnum.nullable().optional(),
  smcbCardId: z.string().nullable().optional(),
  approvedKassen: z.array(z.string()).optional(),
  billingAgencyName: z.string().nullable().optional(),
  billingAgencyIk: z.string().nullable().optional(),
});

export const TenantSettingsUpdateSchema = z.object({
  name: z.string().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  strasseHausnummer: z.string().nullable().optional(),
  plzOrt: z.string().nullable().optional(),
  telefon: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  datenschutzbeauftragterName: z.string().nullable().optional(),
  datenschutzbeauftragterEmail: z.string().nullable().optional(),
  ikNummer: ikNumberSchema.nullable().optional(),
  kimAddress: kimAddressSchema.nullable().optional(),
  tiGatewayProvider: TiGatewayProviderEnum.nullable().optional(),
  smcbCardId: z.string().nullable().optional(),
  approvedKassen: z.array(ikNumberSchema).optional(),
  billingAgencyName: z.string().nullable().optional(),
  billingAgencyIk: ikNumberSchema.nullable().optional(),
  agentsEnabled: z.record(z.boolean()).optional(),
});

export type TenantSettingsUpdate = z.infer<typeof TenantSettingsUpdateSchema>;
