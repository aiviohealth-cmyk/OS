import {
  type PatientAssessment,
  type NewPatientAssessment,
  type TenantId,
  and,
  db,
  eq,
  patientAssessments,
} from "@aivio/db";
import type { PatientAssessmentType } from "../../../schemas/stammdaten.js";

export class PatientAssessmentsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatientId(
    patientId: string,
    type?: PatientAssessmentType
  ): Promise<PatientAssessment[]> {
    const conditions = [
      eq(patientAssessments.patientId, patientId),
      eq(patientAssessments.tenantId, this.tenantId),
    ];

    if (type) {
      conditions.push(eq(patientAssessments.assessmentType, type));
    }

    const result = await db
      .select()
      .from(patientAssessments)
      .where(and(...conditions))
      .orderBy(patientAssessments.assessmentDatum);

    return result;
  }

  async findById(id: string): Promise<PatientAssessment | undefined> {
    const result = await db
      .select()
      .from(patientAssessments)
      .where(and(eq(patientAssessments.id, id), eq(patientAssessments.tenantId, this.tenantId)))
      .limit(1);

    return result[0];
  }

  async create(
    data: Omit<NewPatientAssessment, "id" | "tenantId" | "createdAt">
  ): Promise<PatientAssessment> {
    const result = await db
      .insert(patientAssessments)
      .values({
        ...data,
        tenantId: this.tenantId,
      })
      .returning();

    return result[0];
  }
}
