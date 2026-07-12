import {
  type TenantId,
  createTenantDb,
  doctors,
  doctorsDirectory,
  patientDoctors,
  patients,
} from "@orai/db";
import { and, desc, eq, sql } from "@orai/db";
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
        lanr: data.lanr ?? null,
        nachname: data.nachname,
        vorname: data.vorname ?? null,
        titel: data.titel ?? null,
        fachgebiet: data.fachgebiet ?? null,
        praxisName: data.praxisName ?? null,
        strasse: data.strasse ?? null,
        plz: data.plz ?? null,
        ort: data.ort ?? null,
        telefon: data.telefon ?? null,
        fax: data.fax ?? null,
        bsnr: data.bsnr ?? null,
      })
      .onConflictDoUpdate({
        target: [doctors.tenantId, doctors.lanr],
        set: {
          nachname: data.nachname,
          vorname: data.vorname ?? null,
          titel: data.titel ?? null,
          fachgebiet: data.fachgebiet ?? null,
          praxisName: data.praxisName ?? null,
          strasse: data.strasse ?? null,
          plz: data.plz ?? null,
          ort: data.ort ?? null,
          telefon: data.telefon ?? null,
          fax: data.fax ?? null,
          bsnr: data.bsnr ?? null,
          updatedAt: new Date(),
        },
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
        .select({
          id: doctors.id,
          tenantId: doctors.tenantId,
          lanr: doctors.lanr,
          nachname: doctors.nachname,
          vorname: doctors.vorname,
          titel: doctors.titel,
          fachgebiet: doctors.fachgebiet,
          praxisName: doctors.praxisName,
          strasse: doctors.strasse,
          plz: doctors.plz,
          ort: doctors.ort,
          telefon: doctors.telefon,
          fax: doctors.fax,
          bsnr: doctors.bsnr,
          createdAt: doctors.createdAt,
          updatedAt: doctors.updatedAt,
          syncStatus: sql<`in_sync` | `out_of_sync` | `not_found`>`CASE
            WHEN doctors.lanr IS NULL THEN 'not_found'
            WHEN doctors_directory.lanr IS NULL THEN 'not_found'
            WHEN doctors.strasse IS DISTINCT FROM doctors_directory.street
              OR doctors.plz IS DISTINCT FROM doctors_directory.postalcode
              OR doctors.ort IS DISTINCT FROM doctors_directory.city
              OR doctors.vorname IS DISTINCT FROM doctors_directory.vorname
              OR doctors.nachname IS DISTINCT FROM doctors_directory.nachname
            THEN 'out_of_sync'
            ELSE 'in_sync'
          END`,
        })
        .from(doctors)
        .leftJoin(doctorsDirectory, eq(doctorsDirectory.lanr, doctors.lanr))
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

    const updateData: Partial<typeof doctors.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (data.lanr !== undefined) updateData.lanr = data.lanr;
    if (data.nachname !== undefined) updateData.nachname = data.nachname;
    if (data.vorname !== undefined) updateData.vorname = data.vorname;
    if (data.titel !== undefined) updateData.titel = data.titel;
    if (data.fachgebiet !== undefined) updateData.fachgebiet = data.fachgebiet;
    if (data.praxisName !== undefined) updateData.praxisName = data.praxisName;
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

  async computeSyncDiff(doctorId: string) {
    const db = await createTenantDb(this.tenantId);

    const tenantDoctor = await db.query.doctors?.findFirst({
      where: and(eq(doctors.id, doctorId), eq(doctors.tenantId, this.tenantId)),
    });

    if (!tenantDoctor) {
      throw new Error("Doctor not found");
    }

    if (!tenantDoctor.lanr) {
      return {
        inSync: false,
        diff: [],
        syncStatus: "not_found" as const,
        message: "No LANR available",
      };
    }

    const directoryDoctor = await db
      .select()
      .from(doctorsDirectory)
      .where(eq(doctorsDirectory.lanr, tenantDoctor.lanr))
      .limit(1);

    if (directoryDoctor.length === 0) {
      return {
        inSync: false,
        diff: [],
        syncStatus: "not_found" as const,
        message: "LANR not found in central directory",
      };
    }

    const directoryEntry = directoryDoctor[0];
    const diff: { field: string; tenantValue: string | null; directoryValue: string | null }[] = [];

    const fieldMapping = [
      { tenantField: "strasse", directoryField: "street" },
      { tenantField: "plz", directoryField: "postalCode" },
      { tenantField: "ort", directoryField: "city" },
      { tenantField: "vorname", directoryField: "vorname" },
      { tenantField: "nachname", directoryField: "nachname" },
    ] as const;

    for (const { tenantField, directoryField } of fieldMapping) {
      const tenantValue = tenantDoctor[tenantField as keyof typeof tenantDoctor] as string | null;
      const directoryValue = directoryEntry[directoryField as keyof typeof directoryEntry] as
        | string
        | null;

      if (tenantValue !== directoryValue) {
        diff.push({
          field: tenantField,
          tenantValue: tenantValue || null,
          directoryValue: directoryValue || null,
        });
      }
    }

    return {
      inSync: diff.length === 0,
      diff,
      syncStatus: diff.length === 0 ? ("in_sync" as const) : ("out_of_sync" as const),
    };
  }

  async syncFromDirectory(doctorId: string) {
    const db = await createTenantDb(this.tenantId);

    const tenantDoctor = await db.query.doctors?.findFirst({
      where: and(eq(doctors.id, doctorId), eq(doctors.tenantId, this.tenantId)),
    });

    if (!tenantDoctor) {
      throw new Error("Doctor not found");
    }

    if (!tenantDoctor.lanr) {
      throw new Error("Cannot sync: Doctor has no LANR");
    }

    const directoryEntry = await db
      .select()
      .from(doctorsDirectory)
      .where(eq(doctorsDirectory.lanr, tenantDoctor.lanr))
      .limit(1);

    if (directoryEntry.length === 0) {
      throw new Error("No matching entry found in central directory");
    }

    const dirEntry = directoryEntry[0];

    const updateData: Partial<typeof doctors.$inferInsert> = {
      strasse: dirEntry.street,
      plz: dirEntry.postalCode,
      ort: dirEntry.city,
      vorname: dirEntry.vorname,
      nachname: dirEntry.nachname,
      titel: dirEntry.titel,
      updatedAt: new Date(),
    };

    const result = await db
      .update(doctors)
      .set(updateData)
      .where(and(eq(doctors.id, doctorId), eq(doctors.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }
}
