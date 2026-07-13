import {
  type TenantId,
  createTenantDb,
  doctors,
  doctorsDirectory,
  patientDoctors,
  patients,
  tenants,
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

    const insertValues = {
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
      ...(data.centralDirectoryId && {
        centralDirectoryId: data.centralDirectoryId,
        copiedAt: new Date(),
      }),
    };

    const updateSet = {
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
      ...(data.centralDirectoryId && {
        centralDirectoryId: data.centralDirectoryId,
        copiedAt: new Date(),
      }),
    };

    const result = await db
      .insert(doctors)
      .values(insertValues)
      .onConflictDoUpdate({
        target: [doctors.tenantId, doctors.lanr],
        set: updateSet,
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
          centralDirectoryId: doctors.centralDirectoryId,
          copiedAt: doctors.copiedAt,
          createdAt: doctors.createdAt,
          updatedAt: doctors.updatedAt,
          syncStatus: sql<`in_sync` | `out_of_sync` | `not_found`>`CASE
            WHEN doctors.lanr IS NULL THEN 'not_found'
            WHEN doctors_directory.lanr IS NULL THEN 'not_found'
            WHEN doctors.strasse IS DISTINCT FROM doctors_directory.street
              OR doctors.plz IS DISTINCT FROM doctors_directory.postal_code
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

    const patient = await db.query.patients?.findFirst({
      where: and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
    });

    if (!patient) {
      throw new Error("Patient not found");
    }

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

    const updateData: Partial<typeof doctors.$inferInsert> & Record<string, unknown> = {
      strasse: dirEntry.street,
      plz: dirEntry.postalCode,
      ort: dirEntry.city,
      vorname: dirEntry.vorname,
      nachname: dirEntry.nachname,
      titel: dirEntry.titel,
      updatedAt: new Date(),
    };

    if (!tenantDoctor.copiedAt) {
      updateData.copiedAt = new Date();
    }

    if (!tenantDoctor.centralDirectoryId && dirEntry.id) {
      updateData.centralDirectoryId = dirEntry.id;
    }

    const result = await db
      .update(doctors)
      .set(updateData)
      .where(and(eq(doctors.id, doctorId), eq(doctors.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async getSyncSummary() {
    const db = await createTenantDb(this.tenantId);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDay = now.getDate();

    const tenantResult = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, this.tenantId))
      .limit(1);

    if (!tenantResult || tenantResult.length === 0) {
      throw new Error("Tenant not found");
    }

    const tenantData = tenantResult[0];
    const dismissedAt = tenantData.doctorSyncNotificationDismissedAt;

    const isAfter25th = currentDay >= 26;

    let dismissedThisMonth = false;
    let dismissedUntil: string | null = null;
    if (dismissedAt) {
      const dismissedDate = new Date(dismissedAt);
      dismissedThisMonth =
        dismissedDate.getFullYear() === currentYear && dismissedDate.getMonth() === currentMonth;
      if (dismissedThisMonth) {
        const nextCycle = new Date(currentYear, currentMonth + 1, 26);
        dismissedUntil = nextCycle.toISOString();
      }
    }

    const result = await db
      .select({
        id: doctors.id,
        lanr: doctors.lanr,
        copiedAt: doctors.copiedAt,
        centralDirectoryId: doctors.centralDirectoryId,
        street: doctors.strasse,
        postalCode: doctors.plz,
        city: doctors.ort,
        vorname: doctors.vorname,
        nachname: doctors.nachname,
        directoryStreet: doctorsDirectory.street,
        directoryPostalCode: doctorsDirectory.postalCode,
        directoryCity: doctorsDirectory.city,
        directoryVorname: doctorsDirectory.vorname,
        directoryNachname: doctorsDirectory.nachname,
        directoryUpdatedAt: doctorsDirectory.updatedAt,
      })
      .from(doctors)
      .leftJoin(doctorsDirectory, eq(doctorsDirectory.lanr, doctors.lanr))
      .where(
        and(
          eq(doctors.tenantId, this.tenantId),
          sql`${doctors.copiedAt} IS NOT NULL`,
          sql`${doctorsDirectory.lanr} IS NOT NULL`
        )
      );

    let outOfSyncCount = 0;

    for (const doctor of result) {
      const hasDiff =
        doctor.street !== doctor.directoryStreet ||
        doctor.postalCode !== doctor.directoryPostalCode ||
        doctor.city !== doctor.directoryCity ||
        doctor.vorname !== doctor.directoryVorname ||
        doctor.nachname !== doctor.directoryNachname;

      if (hasDiff) {
        outOfSyncCount++;
      }
    }

    const hasMonthlyNotification = isAfter25th && !dismissedThisMonth && outOfSyncCount > 0;

    return {
      hasMonthlyNotification,
      outOfSyncCopiedCount: outOfSyncCount,
      dismissedUntil,
      isAfter25th,
      totalCopiedDoctors: result.length,
    };
  }

  async adoptAll() {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .select({
        id: doctors.id,
        lanr: doctors.lanr,
        copiedAt: doctors.copiedAt,
        centralDirectoryId: doctors.centralDirectoryId,
        street: doctors.strasse,
        plz: doctors.plz,
        ort: doctors.ort,
        vorname: doctors.vorname,
        nachname: doctors.nachname,
        directoryStreet: doctorsDirectory.street,
        directoryPostalCode: doctorsDirectory.postalCode,
        directoryCity: doctorsDirectory.city,
        directoryVorname: doctorsDirectory.vorname,
        directoryNachname: doctorsDirectory.nachname,
      })
      .from(doctors)
      .leftJoin(doctorsDirectory, eq(doctorsDirectory.lanr, doctors.lanr))
      .where(
        and(
          eq(doctors.tenantId, this.tenantId),
          sql`${doctors.copiedAt} IS NOT NULL`,
          sql`${doctorsDirectory.lanr} IS NOT NULL`
        )
      );

    const adopted: any[] = [];

    for (const doctor of result) {
      const hasDiff =
        doctor.street !== doctor.directoryStreet ||
        doctor.plz !== doctor.directoryPostalCode ||
        doctor.ort !== doctor.directoryCity ||
        doctor.vorname !== doctor.directoryVorname ||
        doctor.nachname !== doctor.directoryNachname;

      if (hasDiff) {
        const updated = await db
          .update(doctors)
          .set({
            strasse: doctor.directoryStreet ?? undefined,
            plz: doctor.directoryPostalCode ?? undefined,
            ort: doctor.directoryCity ?? undefined,
            vorname: doctor.directoryVorname ?? undefined,
            nachname: doctor.directoryNachname ?? undefined,
            copiedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(doctors.id, doctor.id))
          .returning();

        if (updated[0]) {
          adopted.push(updated[0]);
        }
      }
    }

    return { adopted, count: adopted.length };
  }

  async dismissNotification() {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(tenants)
      .set({
        doctorSyncNotificationDismissedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(tenants.id, this.tenantId))
      .returning();

    return result[0];
  }
}
