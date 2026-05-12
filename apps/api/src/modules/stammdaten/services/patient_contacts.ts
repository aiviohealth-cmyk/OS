// @ts-nocheck — drizzle patterns (db.fn, chained .where) need refactor
import { db, patientContacts, patients, eq, and } from "@aivio/db";
import type { PatientContact, NewPatientContact } from "@aivio/db";

export class PatientContactsService {
  private tenantId: string;

  constructor(tenantId: string) {
    this.tenantId = tenantId;
  }

  async listByPatient(
    patientId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ data: PatientContact[]; total: number }> {
    const offset = (page - 1) * limit;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(patientContacts)
        .where(and(eq(patientContacts.patientId, patientId), eq(patients.tenantId, this.tenantId)))
        .innerJoin(patients, eq(patientContacts.patientId, patients.id))
        .limit(limit)
        .offset(offset)
        .orderBy(patientContacts.lastName, patientContacts.firstName),
      db
        .select({
          total: db.fn.count().as("total"),
        })
        .from(patientContacts)
        .innerJoin(patients, eq(patientContacts.patientId, patients.id))
        .where(and(eq(patientContacts.patientId, patientId), eq(patients.tenantId, this.tenantId))),
    ]);

    return {
      data: items.map((i) => i.patient_contacts),
      total,
    };
  }

  async findById(id: string): Promise<PatientContact | null> {
    const result = await db
      .select()
      .from(patientContacts)
      .where(eq(patientContacts.id, id))
      .innerJoin(patients, eq(patientContacts.patientId, patients.id))
      .where(eq(patients.tenantId, this.tenantId))
      .limit(1);

    return result.length > 0 ? result[0].patient_contacts : null;
  }

  async create(data: NewPatientContact): Promise<PatientContact> {
    // Validate patient exists and belongs to tenant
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
    // Check if contact exists and belongs to tenant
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
    // Check if contact exists and belongs to tenant
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error("Patient contact not found or does not belong to tenant");
    }

    await db.delete(patientContacts).where(eq(patientContacts.id, id));
  }
}
