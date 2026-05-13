import { db, patientKostentraeger, patients, eq, and, count } from "@aivio/db";
import type { PatientKostentraeger, NewPatientKostentraeger } from "@aivio/db";

export class PatientKostentraegerService {
  private tenantId: string;

  constructor(tenantId: string) {
    this.tenantId = tenantId;
  }

  async listByPatient(
    patientId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ data: PatientKostentraeger[]; total: number }> {
    const offset = (page - 1) * limit;

    const baseWhere = and(
      eq(patientKostentraeger.patientId, patientId),
      eq(patients.tenantId, this.tenantId)
    );

    const items = await db
      .select({
        patientId: patientKostentraeger.patientId,
        kostentraegerId: patientKostentraeger.kostentraegerId,
        sgbType: patientKostentraeger.sgbType,
        isPrimary: patientKostentraeger.isPrimary,
        validFrom: patientKostentraeger.validFrom,
        validTo: patientKostentraeger.validTo,
        versichertenNummer: patientKostentraeger.versichertenNummer,
        genehmigungsnummer: patientKostentraeger.genehmigungsnummer,
        createdAt: patientKostentraeger.createdAt,
        updatedAt: patientKostentraeger.updatedAt,
      })
      .from(patientKostentraeger)
      .innerJoin(patients, eq(patientKostentraeger.patientId, patients.id))
      .where(baseWhere)
      .limit(limit)
      .offset(offset)
      .orderBy(patientKostentraeger.validFrom);

    const [{ count: total }] = await db
      .select({ count: count() })
      .from(patientKostentraeger)
      .innerJoin(patients, eq(patientKostentraeger.patientId, patients.id))
      .where(baseWhere);

    return {
      data: items,
      total: Number(total),
    };
  }

  async findByPatientId(patientId: string): Promise<PatientKostentraeger[]> {
    const result = await db
      .select({
        patientId: patientKostentraeger.patientId,
        kostentraegerId: patientKostentraeger.kostentraegerId,
        sgbType: patientKostentraeger.sgbType,
        isPrimary: patientKostentraeger.isPrimary,
        validFrom: patientKostentraeger.validFrom,
        validTo: patientKostentraeger.validTo,
        versichertenNummer: patientKostentraeger.versichertenNummer,
        genehmigungsnummer: patientKostentraeger.genehmigungsnummer,
        createdAt: patientKostentraeger.createdAt,
        updatedAt: patientKostentraeger.updatedAt,
      })
      .from(patientKostentraeger)
      .innerJoin(patients, eq(patientKostentraeger.patientId, patients.id))
      .where(
        and(eq(patientKostentraeger.patientId, patientId), eq(patients.tenantId, this.tenantId))
      );

    return result;
  }

  async create(data: NewPatientKostentraeger): Promise<PatientKostentraeger> {
    const patientExists = await db
      .select({ id: patients.id })
      .from(patients)
      .where(and(eq(patients.id, data.patientId), eq(patients.tenantId, this.tenantId)))
      .limit(1);

    if (patientExists.length === 0) {
      throw new Error("Patient not found or does not belong to tenant");
    }

    const [inserted] = await db
      .insert(patientKostentraeger)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return inserted;
  }

  async deleteByPatientId(patientId: string, kostentraegerId: string): Promise<void> {
    const existingResult = await db
      .select({
        patientId: patientKostentraeger.patientId,
        kostentraegerId: patientKostentraeger.kostentraegerId,
      })
      .from(patientKostentraeger)
      .innerJoin(patients, eq(patientKostentraeger.patientId, patients.id))
      .where(
        and(
          eq(patientKostentraeger.patientId, patientId),
          eq(patientKostentraeger.kostentraegerId, kostentraegerId),
          eq(patients.tenantId, this.tenantId)
        )
      )
      .limit(1);

    if (existingResult.length === 0) {
      throw new Error("Patient kostentraeger assignment not found or does not belong to tenant");
    }

    await db
      .delete(patientKostentraeger)
      .where(
        and(
          eq(patientKostentraeger.patientId, patientId),
          eq(patientKostentraeger.kostentraegerId, kostentraegerId)
        )
      );
  }
}
