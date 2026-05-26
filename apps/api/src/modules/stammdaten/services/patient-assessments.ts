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
import { AssessmentDueCalculator } from "./assessment-due-calculator.js";

export interface AssessmentWithDueStatus extends PatientAssessment {
  dueStatus: {
    status: "ok" | "due_soon" | "overdue";
    dueDate: Date;
    nextVisitDate: Date | null;
    lastAssessmentDate: Date | null;
    intervalDays: number | null;
  };
}

export class PatientAssessmentsService {
  private tenantId: TenantId;
  private dueCalculator: AssessmentDueCalculator;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
    this.dueCalculator = new AssessmentDueCalculator(tenantId);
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

  async listWithDueStatus(patientId: string): Promise<AssessmentWithDueStatus[]> {
    const assessments = await db
      .select()
      .from(patientAssessments)
      .where(
        and(
          eq(patientAssessments.patientId, patientId),
          eq(patientAssessments.tenantId, this.tenantId)
        )
      )
      .orderBy(patientAssessments.assessmentDatum);

    const assessmentsByType = new Map<PatientAssessmentType, PatientAssessment[]>();

    for (const assessment of assessments) {
      const type = assessment.assessmentType as PatientAssessmentType;
      if (!assessmentsByType.has(type)) {
        assessmentsByType.set(type, []);
      }
      assessmentsByType.get(type)!.push(assessment);
    }

    const result: AssessmentWithDueStatus[] = [];

    for (const [type, typeAssessments] of assessmentsByType.entries()) {
      const latest = typeAssessments[typeAssessments.length - 1];
      const dueStatus = await this.dueCalculator.calculateDueStatus(patientId, type);

      result.push({
        ...latest,
        dueStatus,
      } as AssessmentWithDueStatus);
    }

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
