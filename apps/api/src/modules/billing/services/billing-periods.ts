// @ts-nocheck
import { db } from "@aivio/db";
import {
  billingPeriods,
  billingClaims,
  billingPositions,
  serviceRecords,
  patients,
  kostentraeger,
  leistungskomplexe,
  type BillingPeriod,
} from "@aivio/db";
import { eq, and, gte, lte, inArray } from "@aivio/db";

export class BillingPeriodsService {
  async getPeriod(
    tenantId: string,
    periodId: string,
  ): Promise<BillingPeriod | undefined> {
    const [period] = await db
      .select()
      .from(billingPeriods)
      .where(
        and(
          eq(billingPeriods.id, periodId),
          eq(billingPeriods.tenantId, tenantId),
        ),
      );
    return period;
  }

  async listPeriods(
    tenantId: string,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<BillingPeriod[]> {
    let query = db
      .select()
      .from(billingPeriods)
      .where(eq(billingPeriods.tenantId, tenantId));

    if (filters?.status) {
      query = query.where(eq(billingPeriods.status, filters.status as any));
    }

    const limit = filters?.limit ?? 100;
    const offset = filters?.offset ?? 0;

    return query.limit(limit).offset(offset);
  }

  async closePeriod(
    tenantId: string,
    year: number,
    month: number,
  ): Promise<{
    period: BillingPeriod;
    claimsGenerated: number;
  }> {
    const existingPeriod = await db
      .select()
      .from(billingPeriods)
      .where(
        and(
          eq(billingPeriods.tenantId, tenantId),
          eq(billingPeriods.year, year),
          eq(billingPeriods.month, month),
        ),
      )
      .then((r) => r[0]);

    if (existingPeriod?.status === "closed") {
      throw new Error(`Period ${year}-${month} is already closed`);
    }

    // Ensure period exists
    const [period] = existingPeriod
      ? [existingPeriod]
      : await db
          .insert(billingPeriods)
          .values({
            tenantId,
            year,
            month,
            status: "open",
          })
          .returning();

    // Generate claims from service records
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const records = await db
      .select({
        id: serviceRecords.id,
        patientId: serviceRecords.patientId,
        lkId: serviceRecords.lkId,
        quantity: serviceRecords.quantity,
        kostentraegerId: patients.kostentraegerId,
      })
      .from(serviceRecords)
      .innerJoin(patients, eq(serviceRecords.patientId, patients.id))
      .where(
        and(
          eq(serviceRecords.tenantId, tenantId),
          eq(serviceRecords.status, "confirmed"),
          gte(serviceRecords.performedAt, startDate),
          lte(serviceRecords.performedAt, endDate),
        ),
      );

    // Fetch kostentraeger info for all referenced patients
    const ktIds = [
      ...new Set(records.map((r) => r.kostentraegerId).filter(Boolean)),
    ];
    const ktRecords =
      ktIds.length > 0
        ? await db
            .select()
            .from(kostentraeger)
            .where(inArray(kostentraeger.id, ktIds))
        : [];
    const ktMap = new Map(ktRecords.map((kt) => [kt.id, kt]));

    // Fetch LK base prices
    const lkIds = [...new Set(records.map((r) => r.lkId))];
    const lkRecords =
      lkIds.length > 0
        ? await db
            .select()
            .from(leistungskomplexe)
            .where(inArray(leistungskomplexe.id, lkIds))
        : [];
    const lkMap = new Map(lkRecords.map((lk) => [lk.id, lk]));

    // Group by patient + kostenträger to create one claim per patient/payer pair
    const claimMap = new Map();
    for (const record of records) {
      if (!record.kostentraegerId) continue;
      const key = `${record.patientId}:${record.kostentraegerId}`;
      if (!claimMap.has(key)) {
        claimMap.set(key, {
          patientId: record.patientId,
          kostentraegerId: record.kostentraegerId,
          serviceRecords: [],
        });
      }
      claimMap.get(key).serviceRecords.push(record);
    }

    let claimsGenerated = 0;
    for (const claimData of claimMap.values()) {
      const kt = ktMap.get(claimData.kostentraegerId);
      if (!kt) continue;

      let totalCents = 0;
      for (const rec of claimData.serviceRecords) {
        const lk = lkMap.get(rec.lkId);
        totalCents += (lk?.basePriceCents ?? 0) * (rec.quantity ?? 1);
      }

      const [claim] = await db
        .insert(billingClaims)
        .values({
          tenantId,
          billingPeriodId: period.id,
          patientId: claimData.patientId,
          kostentraegerIk: kt.ikNummer ?? "",
          kostentraegerName: kt.name,
          totalCents,
          status: "draft",
        })
        .returning();

      for (const rec of claimData.serviceRecords) {
        const lk = lkMap.get(rec.lkId);
        const unitCents = lk?.basePriceCents ?? 0;
        await db.insert(billingPositions).values({
          claimId: claim.id,
          serviceRecordId: rec.id,
          lkId: rec.lkId,
          quantity: rec.quantity ?? 1,
          unitCents,
          totalCents: unitCents * (rec.quantity ?? 1),
        });
      }

      claimsGenerated++;
    }

    // Close period
    const [closedPeriod] = await db
      .update(billingPeriods)
      .set({
        status: "closed",
        closedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(billingPeriods.id, period.id))
      .returning();

    return {
      period: closedPeriod,
      claimsGenerated,
    };
  }
}

export const billingPeriodsService = new BillingPeriodsService();
