import { z } from "zod";

export const DocTypeEnum = z.enum([
  "SIS",
  "CARE_PLAN",
  "VISIT_NOTE",
  "WOUND",
  "MEDICATION",
  "CUSTOM",
]);
export const DocStatusEnum = z.enum([
  "DRAFT",
  "FINAL",
  "CORRECTED",
  "ARCHIVED",
]);
export const CarePlanStatusEnum = z.enum(["ACTIVE", "EXPIRED", "SUPERSEDED"]);
export const VoiceStatusEnum = z.enum([
  "PENDING",
  "PROCESSING",
  "DONE",
  "FAILED",
]);
export const ExpertStandardTypeEnum = z.enum([
  "DEKUBITUS",
  "STURZ",
  "ERNAEHRUNG",
  "SCHMERZ",
  "KONTINENZ",
  "WUNDEN",
]);

// Doc Entry schemas
export const CreateDocEntrySchema = z.object({
  patientId: z.string().uuid(),
  docType: DocTypeEnum,
  templateId: z.string().uuid().optional(),
  content: z.record(z.unknown()).default({}),
  clientId: z.string().optional(),
});

export const UpdateDocEntrySchema = z.object({
  content: z.record(z.unknown()).optional(),
  status: DocStatusEnum.optional(),
});

export const SignDocEntrySchema = z.object({
  signedBy: z.string().uuid(),
});

// SIS Assessment schemas
export const CreateSisAssessmentSchema = z.object({
  patientId: z.string().uuid(),
  assessmentDate: z.string().date(),
  thematicField1: z.record(z.unknown()).optional(),
  thematicField2: z.record(z.unknown()).optional(),
  thematicField3: z.record(z.unknown()).optional(),
  thematicField4: z.record(z.unknown()).optional(),
  thematicField5: z.record(z.unknown()).optional(),
  thematicField6: z.record(z.unknown()).optional(),
  individualRisk: z.record(z.unknown()).optional(),
  mainProblem: z.string().optional(),
});

export const UpdateSisAssessmentSchema =
  CreateSisAssessmentSchema.partial().omit({
    patientId: true,
  });

// Care Plan schemas
export const CreateCarePlanSchema = z.object({
  patientId: z.string().uuid(),
  sisId: z.string().uuid(),
  validFrom: z.string().date(),
  validTo: z.string().date().optional(),
});

export const UpdateCarePlanSchema = z.object({
  validTo: z.string().date().optional(),
  status: CarePlanStatusEnum.optional(),
});

// Care Plan Item schemas
export const CreateCarePlanItemSchema = z.object({
  leistungskomplexId: z.string().uuid().optional(),
  description: z.string().min(1),
  frequency: z.record(z.unknown()).optional(),
  responsibleQualification: z.string().optional(),
  sortOrder: z.number().int().default(0),
  notes: z.string().optional(),
});

export const UpdateCarePlanItemSchema = z.object({
  description: z.string().optional(),
  frequency: z.record(z.unknown()).optional(),
  responsibleQualification: z.string().optional(),
  sortOrder: z.number().int().optional(),
  notes: z.string().optional(),
});

// Vital Signs schemas
export const CreateVitalSignSchema = z.object({
  patientId: z.string().uuid(),
  recordedAt: z.string().datetime().optional(),
  systolicBp: z.number().int().min(0).max(300).optional(),
  diastolicBp: z.number().int().min(0).max(200).optional(),
  pulse: z.number().int().min(0).max(300).optional(),
  temperature: z.number().min(30).max(45).optional(),
  bloodGlucose: z.number().min(0).max(600).optional(),
  o2Saturation: z.number().int().min(0).max(100).optional(),
  weight: z.number().min(0).max(300).optional(),
  painNrs: z.number().int().min(0).max(10).optional(),
  notes: z.string().optional(),
  clientId: z.string().optional(),
});

export const UpdateVitalSignSchema = CreateVitalSignSchema.partial().omit({
  patientId: true,
});

export const VitalSignSyncPayloadSchema = z.object({
  clientId: z.string(),
  patientId: z.string().uuid(),
  recordedAt: z.string().datetime(),
  systolicBp: z.number().int().optional(),
  diastolicBp: z.number().int().optional(),
  pulse: z.number().int().optional(),
  temperature: z.number().optional(),
  bloodGlucose: z.number().optional(),
  o2Saturation: z.number().int().optional(),
  weight: z.number().optional(),
  painNrs: z.number().int().optional(),
  notes: z.string().optional(),
});

export const VitalSignBulkSyncSchema = z.object({
  entries: z.array(VitalSignSyncPayloadSchema),
});

export const SetVitalSignThresholdSchema = z.object({
  metric: z.string(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
});

// Expert Assessment schemas
export const CreateExpertAssessmentSchema = z.object({
  patientId: z.string().uuid(),
  standardType: ExpertStandardTypeEnum,
  assessmentDate: z.string().date(),
  data: z.record(z.unknown()),
  clientId: z.string().optional(),
});

export const UpdateExpertAssessmentSchema = z.object({
  data: z.record(z.unknown()).optional(),
  assessmentDate: z.string().date().optional(),
  reviewedBy: z.string().uuid().optional(),
});

// Wound Documentation schemas
export const CreateWoundDocumentationSchema = z.object({
  patientId: z.string().uuid(),
  woundLocation: z.string().min(1),
  woundType: z.string().min(1),
  assessmentDate: z.string().date(),
  lengthMm: z.number().int().positive().optional(),
  widthMm: z.number().int().positive().optional(),
  depthMm: z.number().int().positive().optional(),
  woundStage: z.string().optional(),
  exudateType: z.string().optional(),
  exudateAmount: z.string().optional(),
  surroundingTissue: z.string().optional(),
  treatmentUsed: z.string().optional(),
  dressingType: z.string().optional(),
  notes: z.string().optional(),
  clientId: z.string().optional(),
});

export const UpdateWoundDocumentationSchema =
  CreateWoundDocumentationSchema.partial().omit({
    patientId: true,
  });

// Template schemas
export const CreateDocTemplateSchema = z.object({
  name: z.string().max(200),
  docType: DocTypeEnum,
  schema: z.record(z.unknown()),
  defaultContent: z.record(z.unknown()).optional(),
  isSystem: z.boolean().default(false),
});

// Sync schemas
export const DocEntrySyncPayloadSchema = z.object({
  clientId: z.string(),
  patientId: z.string().uuid(),
  docType: DocTypeEnum,
  content: z.record(z.unknown()),
  status: DocStatusEnum,
  createdAt: z.string().datetime(),
});

export const BulkSyncSchema = z.object({
  entries: z.array(DocEntrySyncPayloadSchema),
});

export type CreateDocEntry = z.infer<typeof CreateDocEntrySchema>;
export type UpdateDocEntry = z.infer<typeof UpdateDocEntrySchema>;
export type CreateSisAssessment = z.infer<typeof CreateSisAssessmentSchema>;
export type UpdateSisAssessment = z.infer<typeof UpdateSisAssessmentSchema>;
export type CreateCarePlan = z.infer<typeof CreateCarePlanSchema>;
export type UpdateCarePlan = z.infer<typeof UpdateCarePlanSchema>;
export type CreateCarePlanItem = z.infer<typeof CreateCarePlanItemSchema>;
export type UpdateCarePlanItem = z.infer<typeof UpdateCarePlanItemSchema>;
export type CreateVitalSign = z.infer<typeof CreateVitalSignSchema>;
export type UpdateVitalSign = z.infer<typeof UpdateVitalSignSchema>;
export type VitalSignSyncPayload = z.infer<typeof VitalSignSyncPayloadSchema>;
export type CreateExpertAssessment = z.infer<
  typeof CreateExpertAssessmentSchema
>;
export type UpdateExpertAssessment = z.infer<
  typeof UpdateExpertAssessmentSchema
>;
export type CreateWoundDocumentation = z.infer<
  typeof CreateWoundDocumentationSchema
>;
export type UpdateWoundDocumentation = z.infer<
  typeof UpdateWoundDocumentationSchema
>;
export type SetVitalSignThreshold = z.infer<typeof SetVitalSignThresholdSchema>;
export type CreateDocTemplate = z.infer<typeof CreateDocTemplateSchema>;
export type BulkSync = z.infer<typeof BulkSyncSchema>;
