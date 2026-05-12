// @ts-nocheck — doctors DB schema (doctors, patientDoctors tables) not yet migrated
import { type TenantId, createTenantDb, doctors, patientDoctors, patients } from "@aivio/db";
import { eq, and, desc, sql } from "@aivio/db";
import type {
  DoctorCreate,
  DoctorUpdate,
  PatientDoctorAssign,
} from "../../../schemas/stammdaten.js";

export class DoctorsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: DoctorCreate) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .insert(doctors)
      .values({
        tenantId: this.tenantId,
        lanr: data.lanr,
        nachname: data.nachname,
        vorname: data.vorname,
        fachgebiet: data.fachgebiet,
        strasse: data.strasse,
        plz: data.plz,
        ort: data.ort,
        telefon: data.telefon,
        fax: data.fax,
        bsnr: data.bsnr,
      })
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.doctors?.findFirst({
      where: and(eq(doctors.id, id), eq(doctors.tenantId, this.tenantId)),
    });
  }

  async list(page: number = 1, limit: number = 50, filters?: { search?: string }) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [eq(doctors.tenantId, this.tenantId)];

    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`${doctors.nachname} ILIKE ${searchTerm} OR ${doctors.vorname} ILIKE ${searchTerm}`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(doctors)
        .where(and(...whereConditions))
        .orderBy(desc(doctors.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(doctors)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async update(id: string, data: DoctorUpdate) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.lanr !== undefined) updateData.lanr = data.lanr;
    if (data.nachname !== undefined) updateData.nachname = data.nachname;
    if (data.vorname !== undefined) updateData.vorname = data.vorname;
    if (data.fachgebiet !== undefined) updateData.fachgebiet = data.fachgebiet;
    if (data.strasse !== undefined) updateData.strasse = data.strasse;
    if (data.plz !== undefined) updateData.plz = data.plz;
    if (data.ort !== undefined) updateData.ort = data.ort;
    if (data.telefon !== undefined) updateData.telefon = data.telefon;
    if (data.fax !== undefined) updateData.fax = data.fax;
    if (data.bsnr !== undefined) updateData.bsnr = data.bsnr;

    const result = await db
      .update(doctors)
      .set(updateData)
      .where(and(eq(doctors.id, id), eq(doctors.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async delete(id: string) {
    const db = await createTenantDb(this.tenantId);

    // Check if doctor is in use
    const inUse = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(patientDoctors)
      .where(eq(patientDoctors.doctorId, id))
      .limit(1);

    if (inUse[0]?.count > 0) {
      throw new Error("Cannot delete doctor: doctor is assigned to patients");
    }

    const result = await db
      .delete(doctors)
      .where(and(eq(doctors.id, id), eq(doctors.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  // Patient-Doctor relationship methods
  async findPatientDoctors(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.patientDoctors?.findMany({
      where: and(
        eq(patientDoctors.patientId, patientId),
        eq(patientDoctors.tenantId, this.tenantId)
      ),
      with: {
        doctor: true,
      },
    });
  }

  async assignDoctorToPatient(patientId: string, data: PatientDoctorAssign) {
    const db = await createTenantDb(this.tenantId);

    // Verify patient exists and belongs to tenant
    const patient = await db.query.patients?.findFirst({
      where: and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
    });

    if (!patient) {
      throw new Error("Patient not found");
    }

    // Verify doctor exists and belongs to tenant
    const doctor = await db.query.doctors?.findFirst({
      where: and(eq(doctors.id, data.doctorId), eq(doctors.tenantId, this.tenantId)),
    });

    if (!doctor) {
      throw new Error("Doctor not found");
    }

    const result = await db
      .insert(patientDoctors)
      .values({
        patientId,
        doctorId: data.doctorId,
        tenantId: this.tenantId,
        isHausarzt: data.isHausarzt,
        gueltigVon: data.gueltigVon,
        gueltigBis: data.gueltigBis,
      })
      .onConflictDoUpdate({
        target: [patientDoctors.patientId, patientDoctors.doctorId],
        set: {
          isHausarzt: data.isHausarzt,
          gueltigVon: data.gueltigVon,
          gueltigBis: data.gueltigBis,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  }

  async updatePatientDoctorAssignment(
    patientId: string,
    doctorId: string,
    data: { isHausarzt?: boolean; gueltigVon?: string; gueltigBis?: string }
  ) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.isHausarzt !== undefined) updateData.isHausarzt = data.isHausarzt;
    if (data.gueltigVon !== undefined) updateData.gueltigVon = data.gueltigVon;
    if (data.gueltigBis !== undefined) updateData.gueltigBis = data.gueltigBis;

    const result = await db
      .update(patientDoctors)
      .set(updateData)
      .where(
        and(
          eq(patientDoctors.patientId, patientId),
          eq(patientDoctors.doctorId, doctorId),
          eq(patientDoctors.tenantId, this.tenantId)
        )
      )
      .returning();

    return result[0];
  }

  async removeDoctorFromPatient(patientId: string, doctorId: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .delete(patientDoctors)
      .where(
        and(
          eq(patientDoctors.patientId, patientId),
          eq(patientDoctors.doctorId, doctorId),
          eq(patientDoctors.tenantId, this.tenantId)
        )
      )
      .returning();

    return result[0];
  }
}
