import { type TenantId, createTenantDb, patientCarePeriods } from "@aivio/db";
import { eq, and, desc } from "@aivio/db";

export class PatientCarePeriodsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.patientCarePeriods.findMany({
      where: eq(patientCarePeriods.patientId, patientId),
      orderBy: [desc(patientCarePeriods.startDate)],
    });
  }

  async create(
    patientId: string,
    data: {
      startDate: string;
      endDate?: string | null;
      reasonForInterruption?: string | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    return db.transaction(async (tx) => {
      // Validate: end_date must be after start_date if provided
      if (data.endDate) {
        if (new Date(data.endDate) <= new Date(data.startDate)) {
          throw new Error("end_date must be after start_date");
        }
      }

      // Check for overlapping periods
      const existingPeriods = await tx.query.patientCarePeriods.findMany({
        where: eq(patientCarePeriods.patientId, patientId),
      });

      const newStart = new Date(data.startDate);
      const newEnd = data.endDate ? new Date(data.endDate) : null;

      for (const period of existingPeriods) {
        const periodStart = new Date(period.startDate);
        const periodEnd = period.endDate ? new Date(period.endDate) : null;

        let hasOverlap: boolean;
        if (periodEnd === null && newEnd === null) {
          hasOverlap = true;
        } else if (periodEnd === null) {
          hasOverlap = newEnd! >= periodStart;
        } else if (newEnd === null) {
          hasOverlap = periodEnd >= newStart;
        } else {
          hasOverlap = periodStart <= newEnd && newStart <= periodEnd;
        }

        if (hasOverlap) {
          throw new Error("Periods cannot overlap");
        }
      }

      const result = await tx
        .insert(patientCarePeriods)
        .values({
          tenantId: this.tenantId,
          patientId,
          startDate: data.startDate,
          endDate: data.endDate,
          reasonForInterruption: data.reasonForInterruption,
        })
        .returning();

      return result[0];
    });
  }

  async update(
    periodId: string,
    patientId: string,
    data: {
      startDate?: string;
      endDate?: string | null;
      reasonForInterruption?: string | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    return db.transaction(async (tx) => {
      const updates: any = {};
      if (data.startDate !== undefined) updates.startDate = data.startDate;
      if (data.endDate !== undefined) updates.endDate = data.endDate;
      if (data.reasonForInterruption !== undefined)
        updates.reasonForInterruption = data.reasonForInterruption;

      // Validate: end_date must be after start_date if both are provided
      if (updates.endDate && updates.startDate) {
        if (new Date(updates.endDate) <= new Date(updates.startDate)) {
          throw new Error("end_date must be after start_date");
        }
      }

      const result = await tx
        .update(patientCarePeriods)
        .set(updates)
        .where(
          and(eq(patientCarePeriods.id, periodId), eq(patientCarePeriods.patientId, patientId))
        )
        .returning();

      return result[0];
    });
  }
}
