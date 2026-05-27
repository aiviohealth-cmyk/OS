import {
  type TenantId,
  and,
  carePlanItems,
  carePlans,
  createTenantDb,
  desc,
  eq,
  leistungsnachweise,
} from "@aivio/db";
import type {
  ApprovePlan,
  CreateCarePlan,
  CreateCarePlanItem,
  RevokePlan,
  UpdateCarePlan,
  UpdateCarePlanItem,
} from "../schemas/care-plan.schema.js";

export class LeistungsplanungService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatient(patientId: string) {
    const db = await createTenantDb(this.tenantId);
    return db.query.carePlans.findMany({
      where: and(eq(carePlans.patientId, patientId), eq(carePlans.tenantId, this.tenantId)),
      orderBy: desc(carePlans.validFrom),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);
    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, id), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) return null;
    const items = await db.query.carePlanItems.findMany({
      where: eq(carePlanItems.carePlanId, id),
    });
    return { ...plan, items };
  }

  async getWithPositionen(id: string) {
    return this.findById(id);
  }

  async createPlan(data: CreateCarePlan, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    // Enforce: max 1 aktiver (approved) Plan pro Patient
    const existingApproved = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.patientId, data.patientId),
        eq(carePlans.tenantId, this.tenantId),
        eq(carePlans.lpStatus as any, "approved")
      ),
    });
    if (existingApproved) {
      throw new Error("APPROVED_PLAN_EXISTS: Patient already has an approved care plan");
    }

    const [result] = await db
      .insert(carePlans)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        sisId: data.sisId ?? null,
        hkpVerordnungId: data.hkpVerordnungId ?? null,
        pflegevertragId: data.pflegevertragId ?? null,
        kostenvoranschlagId: data.kostenvoranschlagId ?? null,
        manualReason: data.manualReason ?? null,
        validFrom: data.validFrom,
        validTo: data.validTo ?? null,
        status: "ACTIVE",
        lpStatus: "draft",
        linkedEstimateId: data.linkedEstimateId ?? null,
        planSource: data.planSource ?? "sis",
        createdBy,
      } as any)
      .returning();

    return result;
  }

  async updatePlan(id: string, data: UpdateCarePlan) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, id), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_APPROVED: Cannot edit an approved care plan");
    }

    const [result] = await db
      .update(carePlans)
      .set({
        ...(data.validTo !== undefined && { validTo: data.validTo }),
        ...(data.linkedEstimateId !== undefined && {
          linkedEstimateId: data.linkedEstimateId,
        }),
        updatedAt: new Date(),
      } as any)
      .where(and(eq(carePlans.id, id), eq(carePlans.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async approvePlan(planId: string, userId: string, dto: ApprovePlan) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_ALREADY_APPROVED");
    }

    const now = new Date();
    const [result] = await db
      .update(carePlans)
      .set({
        lpStatus: "approved",
        approvedByUserId: userId,
        approvedAt: now,
        freigabeNote: dto.freigabeNote ?? null,
        updatedAt: now,
      } as any)
      .where(and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async revokePlan(planId: string, dto: RevokePlan) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus !== "approved") {
      throw new Error("PLAN_NOT_APPROVED: Can only revoke an approved plan");
    }

    // Guard: kein fakturierter Leistungsnachweis hängt am Plan
    const billedLn = await db.query.leistungsnachweise.findFirst({
      where: and(
        eq(leistungsnachweise.patientId, (plan as any).patientId),
        eq(leistungsnachweise.tenantId, this.tenantId),
        eq(leistungsnachweise.status, "billed")
      ),
    });
    if (billedLn) {
      throw new Error("BILLED_RECORDS_EXIST: Cannot revoke plan with billed Leistungsnachweise");
    }

    const [result] = await db
      .update(carePlans)
      .set({
        lpStatus: "draft",
        approvedByUserId: null,
        approvedAt: null,
        freigabeNote: dto.reason,
        updatedAt: new Date(),
      } as any)
      .where(and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async deletePlan(planId: string) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_APPROVED: Cannot delete an approved care plan");
    }

    await db
      .delete(carePlans)
      .where(and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)));
  }

  async addItem(planId: string, data: CreateCarePlanItem) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_APPROVED: Cannot add items to an approved plan");
    }

    const [result] = await db
      .insert(carePlanItems)
      .values({
        carePlanId: planId,
        leistungskomplexId: data.leistungskomplexId ?? null,
        description: data.description,
        frequency: data.frequency ?? null,
        responsibleQualification: data.responsibleQualification ?? null,
        sortOrder: data.sortOrder ?? 0,
        notes: data.notes ?? null,
        wochentage: data.wochentage ?? [],
        zeitfensterVon: data.zeitfensterVon ?? null,
        zeitfensterBis: data.zeitfensterBis ?? null,
        frequenzArt: data.frequenzArt ?? "weekly",
        frequenzWert: data.frequenzWert ?? 1,
        sgbType: data.sgbType ?? null,
        budgetArt: data.budgetArt ?? null,
      } as any)
      .returning();

    return result;
  }

  async updateItem(planId: string, itemId: string, data: UpdateCarePlanItem) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_APPROVED: Cannot edit items of an approved plan");
    }

    const [result] = await db
      .update(carePlanItems)
      .set({
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.leistungskomplexId !== undefined && {
          leistungskomplexId: data.leistungskomplexId,
        }),
        ...(data.frequency !== undefined && { frequency: data.frequency }),
        ...(data.responsibleQualification !== undefined && {
          responsibleQualification: data.responsibleQualification,
        }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.wochentage !== undefined && { wochentage: data.wochentage }),
        ...(data.zeitfensterVon !== undefined && {
          zeitfensterVon: data.zeitfensterVon,
        }),
        ...(data.zeitfensterBis !== undefined && {
          zeitfensterBis: data.zeitfensterBis,
        }),
        ...(data.frequenzArt !== undefined && {
          frequenzArt: data.frequenzArt,
        }),
        ...(data.frequenzWert !== undefined && {
          frequenzWert: data.frequenzWert,
        }),
        ...(data.sgbType !== undefined && { sgbType: data.sgbType }),
        ...(data.budgetArt !== undefined && { budgetArt: data.budgetArt }),
      } as any)
      .where(and(eq(carePlanItems.id, itemId), eq(carePlanItems.carePlanId, planId)))
      .returning();

    return result;
  }

  async deleteItem(planId: string, itemId: string) {
    const db = await createTenantDb(this.tenantId);

    const plan = await db.query.carePlans.findFirst({
      where: and(eq(carePlans.id, planId), eq(carePlans.tenantId, this.tenantId)),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus === "approved") {
      throw new Error("PLAN_APPROVED: Cannot remove items from an approved plan");
    }

    await db
      .delete(carePlanItems)
      .where(and(eq(carePlanItems.id, itemId), eq(carePlanItems.carePlanId, planId)));
  }

  // Touren-Integration: Einsätze aus freigegebenem Plan generieren
  async generateTouren(planId: string) {
    const _db = await createTenantDb(this.tenantId);

    const plan = await this.findById(planId);
    if (!plan) throw new Error("PLAN_NOT_FOUND");
    if ((plan as any).lpStatus !== "approved") {
      throw new Error("PLAN_NOT_APPROVED: Only approved plans generate tours");
    }

    // Placeholder: Touren-Erstellung wird vom ToursModule ausgeführt
    // Hier werden die strukturierten Items zurückgegeben, die der
    // Touren-Dispatcher verarbeitet.
    return {
      planId,
      items: plan.items,
      message: "Tour generation scheduled",
    };
  }
}
