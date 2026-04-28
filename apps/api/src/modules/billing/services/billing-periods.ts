// @ts-nocheck
import { db } from "@aivio/db";
import {
  billingPeriods,
  billingClaims,
  serviceRecords,
  billingPositions,
  BillingPeriod,
} from "@aivio/db";
import { eq, and, gte, lte } from "@aivio/db";

export class BillingPeriodsService {
  async getPeriod(
    tenantId: string,
    periodId: string
  ): Promise<BillingPeriod | undefined> {
    const [period] = await db
      .select()
      .from(billingPeriods)
      .where(
        and(
          eq(billingPeriods.id, periodId),
          eq(billingPeriods.tenantId, tenantId)
        )
      );
    return period;
  }

  async listPeriods(
    tenantId: string,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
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
    month: number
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
          eq(billingPeriods.month, month)
        )
      )
      .then((r) => r[0]);

    if (existingPeriod?.status === "closed") {
      throw new Error(`Period ${year}-${month} is already closed`);
    }

    // Ensure period exists
    const [period] =
      existingPeriod ?
        [existingPeriod]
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
        patientId: serviceRecords.patientId,
        kostentraegerId: serviceRecords.kostentraegerId,
      })
      .from(serviceRecords)
      .where(
        and(
          eq(serviceRecords.tenantId, tenantId),
          eq(serviceRecords.status, "confirmed"),
          gte(serviceRecords.performedAt, startDate),
          lte(serviceRecords.performedAt, endDate)
        )
      );

    // Group by patient + kostenträger to create claims
    const claimMap = new Map<string, string[]>();
    for (const record of records) {
      const key = `${record.patientId}:${record.kostentraegerId}`;
      if (!claimMap.has(key)) {
        claimMap.set(key, []);
      }
    }

    let claimsGenerated = 0;
    for (const [key] of claimMap.entries()) {
      const [patientId, kostentraegerId] = key.split(":");
      await db.insert(billingClaims).values({
        tenantId,
        billingPeriodId: period.id,
        patientId,
        kostentraegerId,
        status: "draft",
      });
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
