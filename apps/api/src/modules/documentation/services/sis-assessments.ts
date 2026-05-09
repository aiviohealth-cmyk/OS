import {
  type TenantId,
  createTenantDb,
  sisAssessments,
  eq,
  and,
  desc,
} from "@aivio/db";
import type {
  CreateSisAssessment,
  UpdateSisAssessment,
} from "../schemas/index.js";

export class SisAssessmentsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async findByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.sisAssessments.findMany({
      where: and(
        eq(sisAssessments.patientId, patientId),
        eq(sisAssessments.tenantId, this.tenantId),
      ),
      orderBy: desc(sisAssessments.assessmentDate),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.sisAssessments.findFirst({
      where: and(
        eq(sisAssessments.id, id),
        eq(sisAssessments.tenantId, this.tenantId),
      ),
    });
  }

  async create(data: CreateSisAssessment, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .insert(sisAssessments)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        assessmentDate: data.assessmentDate,
        thematicField1: data.thematicField1 ?? null,
        thematicField2: data.thematicField2 ?? null,
        thematicField3: data.thematicField3 ?? null,
        thematicField4: data.thematicField4 ?? null,
        thematicField5: data.thematicField5 ?? null,
        thematicField6: data.thematicField6 ?? null,
        individualRisk: data.individualRisk ?? null,
        mainProblem: data.mainProblem ?? null,
        createdBy,
      } as any)
      .returning();

    return result;
  }

  async update(id: string, data: UpdateSisAssessment) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(sisAssessments)
      .set({
        ...(data.assessmentDate !== undefined && {
          assessmentDate: data.assessmentDate,
        }),
        ...(data.thematicField1 !== undefined && {
          thematicField1: data.thematicField1,
        }),
        ...(data.thematicField2 !== undefined && {
          thematicField2: data.thematicField2,
        }),
        ...(data.thematicField3 !== undefined && {
          thematicField3: data.thematicField3,
        }),
        ...(data.thematicField4 !== undefined && {
          thematicField4: data.thematicField4,
        }),
        ...(data.thematicField5 !== undefined && {
          thematicField5: data.thematicField5,
        }),
        ...(data.thematicField6 !== undefined && {
          thematicField6: data.thematicField6,
        }),
        ...(data.individualRisk !== undefined && {
          individualRisk: data.individualRisk,
        }),
        ...(data.mainProblem !== undefined && {
          mainProblem: data.mainProblem,
        }),
        updatedAt: new Date(),
      } as any)
      .where(
        and(
          eq(sisAssessments.id, id),
          eq(sisAssessments.tenantId, this.tenantId),
        ),
      )
      .returning();

    return result;
  }
}
