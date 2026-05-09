import {
  type TenantId,
  createTenantDb,
  verordnungen,
  carePlans,
  patients,
  eq,
  and,
  isNull,
  desc,
} from "@aivio/db";
import type {
  CreateVerordnung,
  UpdateVerordnung,
} from "../schemas/verordnung.schema.js";

export class VerordnungenService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatient(patientId: string) {
    const db = await createTenantDb(this.tenantId);
    return db.query.verordnungen.findMany({
      where: and(
        eq(verordnungen.patientId, patientId),
        eq(verordnungen.tenantId, this.tenantId),
        isNull(verordnungen.deletedAt),
      ),
      orderBy: desc(verordnungen.ausstellungsDatum),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);
    const v = await db.query.verordnungen.findFirst({
      where: and(
        eq(verordnungen.id, id),
        eq(verordnungen.tenantId, this.tenantId),
        isNull(verordnungen.deletedAt),
      ),
    });
    return v ?? null;
  }

  async create(patientId: string, data: CreateVerordnung) {
    const db = await createTenantDb(this.tenantId);

    // Verify patient belongs to tenant
    const patient = await db.query.patients.findFirst({
      where: and(
        eq(patients.id, patientId),
        eq(patients.tenantId, this.tenantId),
      ),
    });
    if (!patient) throw new Error("PATIENT_NOT_FOUND");

    const [result] = await db
      .insert(verordnungen)
      .values({
        tenantId: this.tenantId,
        patientId,
        // DSGVO: nur speichern wenn explizit angefordert
        qrRaw: data.storeQrRaw ? (data.qrRaw ?? null) : null,
        verordnungArt: data.verordnungArt,
        ausstellungsDatum: data.ausstellungsDatum,
        gueltigVon: data.gueltigVon ?? null,
        gueltigBis: data.gueltigBis ?? null,
        arztName: data.arztName ?? null,
        arztLanr: data.arztLanr ?? null,
        arztBsnr: data.arztBsnr ?? null,
        diagnoseIcd: data.diagnoseIcd,
        leistungen: data.leistungen as any,
        status: "active",
      } as any)
      .returning();

    return result;
  }

  async update(id: string, data: UpdateVerordnung) {
    const db = await createTenantDb(this.tenantId);

    const existing = await this.findById(id);
    if (!existing) throw new Error("VERORDNUNG_NOT_FOUND");

    const [result] = await db
      .update(verordnungen)
      .set({
        ...(data.gueltigBis !== undefined && { gueltigBis: data.gueltigBis }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.arztName !== undefined && { arztName: data.arztName }),
        ...(data.diagnoseIcd !== undefined && {
          diagnoseIcd: data.diagnoseIcd,
        }),
        ...(data.leistungen !== undefined && {
          leistungen: data.leistungen as any,
        }),
        updatedAt: new Date(),
      } as any)
      .where(
        and(eq(verordnungen.id, id), eq(verordnungen.tenantId, this.tenantId)),
      )
      .returning();

    return result;
  }

  async linkToPlan(verordnungId: string, planId: string) {
    const db = await createTenantDb(this.tenantId);

    const v = await this.findById(verordnungId);
    if (!v) throw new Error("VERORDNUNG_NOT_FOUND");

    const plan = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.id, planId),
        eq(carePlans.tenantId, this.tenantId),
      ),
    });
    if (!plan) throw new Error("PLAN_NOT_FOUND");

    const [result] = await db
      .update(verordnungen)
      .set({ carePlanId: planId, updatedAt: new Date() } as any)
      .where(
        and(
          eq(verordnungen.id, verordnungId),
          eq(verordnungen.tenantId, this.tenantId),
        ),
      )
      .returning();

    return result;
  }
}
