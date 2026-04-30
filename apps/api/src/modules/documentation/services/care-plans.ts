import {
  type TenantId,
  createTenantDb,
  carePlans,
  carePlanItems,
  eq,
  and,
  desc,
} from "@aivio/db";
import type {
  CreateCarePlan,
  UpdateCarePlan,
  CreateCarePlanItem,
} from "../schemas/index.js";

export class CarePlansService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async findByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.carePlans.findMany({
      where: and(
        eq(carePlans.patientId, patientId),
        eq(carePlans.tenantId, this.tenantId)
      ),
      orderBy: desc(carePlans.validFrom),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.id, id),
        eq(carePlans.tenantId, this.tenantId)
      ),
    });

    if (!plan) return null;

    const items = await db.query.carePlanItems.findMany({
      where: eq(carePlanItems.carePlanId, id),
    });

    return { ...plan, items };
  }

  async create(data: CreateCarePlan, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    await db
      .update(carePlans)
      .set({ status: "SUPERSEDED", updatedAt: new Date() } as any)
      .where(
        and(
          eq(carePlans.patientId, data.patientId),
          eq(carePlans.tenantId, this.tenantId),
          eq(carePlans.status, "ACTIVE" as any)
        )
      );

    const [result] = await db
      .insert(carePlans)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        sisId: data.sisId,
        validFrom: data.validFrom,
        validTo: data.validTo ?? null,
        status: "ACTIVE",
        createdBy,
      } as any)
      .returning();

    return result;
  }

  async update(id: string, data: UpdateCarePlan) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(carePlans)
      .set({
        ...(data.validTo !== undefined && { validTo: data.validTo }),
        ...(data.status !== undefined && { status: data.status }),
        updatedAt: new Date(),
      } as any)
      .where(
        and(eq(carePlans.id, id), eq(carePlans.tenantId, this.tenantId))
      )
      .returning();

    return result;
  }

  async addItem(carePlanId: string, data: CreateCarePlanItem) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .insert(carePlanItems)
      .values({
        carePlanId,
        leistungskomplexId: data.leistungskomplexId ?? null,
        description: data.description,
        frequency: data.frequency ?? null,
        responsibleQualification: data.responsibleQualification ?? null,
        sortOrder: data.sortOrder ?? 0,
        notes: data.notes ?? null,
      } as any)
      .returning();

    return result;
  }

  async removeItem(itemId: string, carePlanId: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .delete(carePlanItems)
      .where(
        and(
          eq(carePlanItems.id, itemId),
          eq(carePlanItems.carePlanId, carePlanId)
        )
      )
      .returning();

    return result;
  }
}
