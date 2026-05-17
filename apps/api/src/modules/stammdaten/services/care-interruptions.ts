import {
  type TenantId,
  createTenantDb,
  careInterruptions,
  patientCarePeriods,
  type InterruptionType,
} from "@aivio/db";
import { eq, and, desc, isNull, sql } from "@aivio/db";

export class CareInterruptionsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.careInterruptions.findMany({
      where: eq(careInterruptions.patientId, patientId),
      orderBy: [desc(careInterruptions.startDate)],
    });
  }

  async getActiveInterruption(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db.query.careInterruptions.findFirst({
      where: and(eq(careInterruptions.patientId, patientId), isNull(careInterruptions.endDate)),
    });

    return result || null;
  }

  async create(
    patientId: string,
    data: {
      type: InterruptionType;
      startDate: string;
      endDate?: string | null;
      notes?: string | null;
      carePeriodId?: string | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    return db.transaction(async (tx) => {
      if (data.endDate) {
        if (new Date(data.endDate) <= new Date(data.startDate)) {
          throw new Error("end_date must be after start_date");
        }
      }

      const hasActiveInterruption = await tx.query.careInterruptions.findFirst({
        where: and(eq(careInterruptions.patientId, patientId), isNull(careInterruptions.endDate)),
      });

      if (hasActiveInterruption && !data.endDate) {
        throw new Error("Patient already has an active interruption");
      }

      const result = await tx
        .insert(careInterruptions)
        .values({
          patientId,
          tenantId: this.tenantId,
          type: data.type,
          startDate: data.startDate,
          endDate: data.endDate,
          notes: data.notes,
          carePeriodId: data.carePeriodId,
        })
        .returning();

      return result[0];
    });
  }

  async update(
    interruptionId: string,
    patientId: string,
    data: {
      startDate?: string;
      endDate?: string | null;
      notes?: string | null;
      type?: InterruptionType;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    return db.transaction(async (tx) => {
      const updates: any = {};
      if (data.startDate !== undefined) updates.startDate = data.startDate;
      if (data.endDate !== undefined) updates.endDate = data.endDate;
      if (data.notes !== undefined) updates.notes = data.notes;
      if (data.type !== undefined) updates.type = data.type;

      if (updates.endDate && updates.startDate) {
        if (new Date(updates.endDate) <= new Date(updates.startDate)) {
          throw new Error("end_date must be after start_date");
        }
      }

      const result = await tx
        .update(careInterruptions)
        .set(updates)
        .where(
          and(eq(careInterruptions.id, interruptionId), eq(careInterruptions.patientId, patientId))
        )
        .returning();

      return result[0];
    });
  }

  async delete(interruptionId: string, patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .delete(careInterruptions)
      .where(
        and(eq(careInterruptions.id, interruptionId), eq(careInterruptions.patientId, patientId))
      )
      .returning();

    return result.length > 0;
  }

  async getCareHistory(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const currentPeriod = await db.query.patientCarePeriods.findFirst({
      where: eq(patientCarePeriods.patientId, patientId),
      orderBy: [desc(patientCarePeriods.startDate)],
    });

    const activeInterruption = await this.getActiveInterruption(patientId);

    const interruptions = await this.listByPatientId(patientId);

    const billingBlocked =
      activeInterruption !== null &&
      ["KRANKENHAUS", "REHABILITATION", "KURZZEITPFLEGE"].includes(activeInterruption.type);

    return {
      currentPeriod: currentPeriod
        ? {
            startDate: currentPeriod.startDate,
            endDate: currentPeriod.endDate,
            status: currentPeriod.endDate ? "ended" : "active",
          }
        : null,
      activeInterruption: activeInterruption
        ? {
            id: activeInterruption.id,
            type: activeInterruption.type,
            startDate: activeInterruption.startDate,
            endDate: activeInterruption.endDate,
            notes: activeInterruption.notes,
          }
        : null,
      interruptions,
      billingBlocked,
    };
  }
}
