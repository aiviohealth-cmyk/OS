import {
  type TenantId,
  and,
  count,
  createTenantDb,
  eq,
  patientContacts,
  patients,
} from "@aivio/db";
import type { NewPatientContact, PatientContact } from "@aivio/db";

export class PatientContactsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatient(
    patientId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ data: PatientContact[]; total: number }> {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const filter = and(
      eq(patientContacts.patientId, patientId),
      eq(patients.tenantId, this.tenantId)
    );

    const [items, countResult] = await Promise.all([
      db
        .select({ contact: patientContacts })
        .from(patientContacts)
        .innerJoin(patients, eq(patientContacts.patientId, patients.id))
        .where(filter)
        .limit(limit)
        .offset(offset)
        .orderBy(patientContacts.lastName, patientContacts.firstName),
      db
        .select({ total: count() })
        .from(patientContacts)
        .innerJoin(patients, eq(patientContacts.patientId, patients.id))
        .where(filter),
    ]);

    return {
      data: items.map((i) => i.contact),
      total: countResult[0]?.total ?? 0,
    };
  }

  async findById(id: string): Promise<PatientContact | null> {
    const db = await createTenantDb(this.tenantId);
    const result = await db
      .select({ contact: patientContacts })
      .from(patientContacts)
      .innerJoin(patients, eq(patientContacts.patientId, patients.id))
      .where(and(eq(patientContacts.id, id), eq(patients.tenantId, this.tenantId)))
      .limit(1);

    return result.length > 0 ? result[0].contact : null;
  }

  async create(data: NewPatientContact): Promise<PatientContact> {
    const db = await createTenantDb(this.tenantId);
    const patientExists = await db
      .select({ id: patients.id })
      .from(patients)
      .where(and(eq(patients.id, data.patientId), eq(patients.tenantId, this.tenantId)))
      .limit(1);

    if (patientExists.length === 0) {
      throw new Error("Patient not found or does not belong to tenant");
    }

    const [inserted] = await db
      .insert(patientContacts)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return inserted;
  }

  async update(id: string, data: Partial<NewPatientContact>): Promise<PatientContact | null> {
    const db = await createTenantDb(this.tenantId);
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const [updated] = await db
      .update(patientContacts)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(patientContacts.id, id))
      .returning();

    return updated || null;
  }

  async delete(id: string): Promise<void> {
    const db = await createTenantDb(this.tenantId);
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error("Patient contact not found or does not belong to tenant");
    }

    await db.delete(patientContacts).where(eq(patientContacts.id, id));
  }
}
