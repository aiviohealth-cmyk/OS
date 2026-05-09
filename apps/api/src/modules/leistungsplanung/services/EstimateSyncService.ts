import {
  type TenantId,
  createTenantDb,
  carePlans,
  carePlanItems,
  estimates,
  estimateItems,
  eq,
  and,
} from "@aivio/db";

export class EstimateSyncService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  // Event handler: care-plan.approved → update linked estimate
  async onCarePlanApproved(planId: string): Promise<void> {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.id, planId),
        eq(carePlans.tenantId, this.tenantId),
      ),
    });

    if (!plan || !(plan as any).linkedEstimateId) return;

    const estimateId = (plan as any).linkedEstimateId as string;

    const estimate = await db.query.estimates.findFirst({
      where: and(
        eq(estimates.id, estimateId),
        eq(estimates.tenantId, this.tenantId),
      ),
    });

    if (!estimate) return;

    const items = await db.query.carePlanItems.findMany({
      where: eq(carePlanItems.carePlanId, planId),
    });

    // Delete existing estimate items and re-create from plan items
    await db
      .delete(estimateItems)
      .where(
        and(
          eq(estimateItems.estimateId, estimateId),
          eq(estimateItems.tenantId, this.tenantId),
        ),
      );

    if (items.length > 0) {
      await db.insert(estimateItems).values(
        items.map((item, idx) => ({
          tenantId: this.tenantId,
          estimateId,
          leistungskomplexId: item.leistungskomplexId ?? null,
          description: item.description,
          unit: "einsatz" as const,
          priceCents: 0,
          unitsPerPeriod: (item as any).frequenzWert ?? 1,
          position: idx,
        })),
      );
    }

    // Set estimate back to draft for re-review by PDL/GF
    await db
      .update(estimates)
      .set({ status: "draft", updatedAt: new Date() } as any)
      .where(
        and(
          eq(estimates.id, estimateId),
          eq(estimates.tenantId, this.tenantId),
        ),
      );
  }
}
