import { z } from "zod";

export const DocTypeEnum = z.enum(["SIS", "CARE_PLAN", "VISIT_NOTE", "WOUND", "MEDICATION", "CUSTOM"]);
export const DocStatusEnum = z.enum(["DRAFT", "FINAL", "CORRECTED", "ARCHIVED"]);
export const CarePlanStatusEnum = z.enum(["ACTIVE", "EXPIRED", "SUPERSEDED"]);
export const VoiceStatusEnum = z.enum(["PENDING", "PROCESSING", "DONE", "FAILED"]);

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

export const UpdateSisAssessmentSchema = CreateSisAssessmentSchema.partial();

// Care Plan schemas
export const CreateCarePlanSchema = z.object({
  patientId: z.string().uuid(),
  sisId: z.string().uuid(),
  validFrom: z.string().date(),
  validTo: z.string().date().optional(),
});

// Care Plan Item schemas
export const UpdateCarePlanItemSchema = z.object({
  description: z.string().optional(),
  frequency: z.record(z.unknown()).optional(),
  responsibleQualification: z.string().optional(),
  notes: z.string().optional(),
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
export type CreateCarePlan = z.infer<typeof CreateCarePlanSchema>;
export type CreateDocTemplate = z.infer<typeof CreateDocTemplateSchema>;
export type BulkSync = z.infer<typeof BulkSyncSchema>;
