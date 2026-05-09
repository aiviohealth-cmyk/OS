import { type TenantId, createTenantDb, staffQualifications } from "@aivio/db";
import { eq, and, sql, isNotNull } from "@aivio/db";

export interface QualificationCreate {
  qualificationName: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  certificateStorageKey?: string | null;
  notes?: string | null;
}

export type QualificationUpdate = Partial<QualificationCreate>;

export class StaffQualificationsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async list(staffId: string) {
    const db = await createTenantDb(this.tenantId);
    return db
      .select()
      .from(staffQualifications)
      .where(
        and(
          eq(staffQualifications.tenantId, this.tenantId),
          eq(staffQualifications.staffId, staffId),
        ),
      )
      .orderBy(staffQualifications.createdAt);
  }

  async create(staffId: string, data: QualificationCreate) {
    const db = await createTenantDb(this.tenantId);
    const [qual] = await db
      .insert(staffQualifications)
      .values({
        tenantId: this.tenantId,
        staffId,
        qualificationName: data.qualificationName,
        issuedAt: data.issuedAt ?? null,
        expiresAt: data.expiresAt ?? null,
        certificateStorageKey: data.certificateStorageKey ?? null,
        notes: data.notes ?? null,
      } as any)
      .returning();
    return qual!;
  }

  async update(qualId: string, staffId: string, data: QualificationUpdate) {
    const db = await createTenantDb(this.tenantId);
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.qualificationName !== undefined)
      updates.qualificationName = data.qualificationName;
    if (data.issuedAt !== undefined) updates.issuedAt = data.issuedAt;
    if (data.expiresAt !== undefined) updates.expiresAt = data.expiresAt;
    if (data.certificateStorageKey !== undefined)
      updates.certificateStorageKey = data.certificateStorageKey;
    if (data.notes !== undefined) updates.notes = data.notes;

    const [qual] = await db
      .update(staffQualifications)
      .set(updates as any)
      .where(
        and(
          eq(staffQualifications.id, qualId),
          eq(staffQualifications.tenantId, this.tenantId),
          eq(staffQualifications.staffId, staffId),
        ),
      )
      .returning();
    return qual ?? null;
  }

  async delete(qualId: string, staffId: string) {
    const db = await createTenantDb(this.tenantId);
    const [qual] = await db
      .delete(staffQualifications)
      .where(
        and(
          eq(staffQualifications.id, qualId),
          eq(staffQualifications.tenantId, this.tenantId),
          eq(staffQualifications.staffId, staffId),
        ),
      )
      .returning();
    return qual ?? null;
  }

  async listExpiring(withinDays: number) {
    const db = await createTenantDb(this.tenantId);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + withinDays);
    const today = new Date().toISOString().split("T")[0]!;
    const cutoffStr = cutoff.toISOString().split("T")[0]!;

    return db
      .select()
      .from(staffQualifications)
      .where(
        and(
          eq(staffQualifications.tenantId, this.tenantId),
          isNotNull(staffQualifications.expiresAt),
          sql`${staffQualifications.expiresAt} >= ${today}`,
          sql`${staffQualifications.expiresAt} <= ${cutoffStr}`,
        ),
      )
      .orderBy(staffQualifications.expiresAt);
  }
}
