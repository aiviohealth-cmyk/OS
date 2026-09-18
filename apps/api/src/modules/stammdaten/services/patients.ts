import { type TenantId, createTenantDb, patients, kostentraeger } from "@orai/db";
import { eq, and, desc, sql, ilike } from "@orai/db";
import { getTableColumns } from "drizzle-orm";
import type { PatientCreate, PatientUpdate } from "../../../schemas/stammdaten.js";

export class PatientsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  private async resolveKostentraegerId(
    db: Awaited<ReturnType<typeof createTenantDb>>,
    kostentraegerId: string | undefined,
    krankenkasseName: string | undefined
  ): Promise<string> {
    if (kostentraegerId) return kostentraegerId;
    if (!krankenkasseName) throw new Error("kostentraegerId or krankenkasse is required");

    const existing = await db
      .select()
      .from(kostentraeger)
      .where(
        and(eq(kostentraeger.tenantId, this.tenantId), ilike(kostentraeger.name, krankenkasseName))
      )
      .limit(1);

    if (existing[0]) return existing[0].id;

    const created = await db
      .insert(kostentraeger)
      .values({
        tenantId: this.tenantId,
        name: krankenkasseName,
        type: "krankenversicherung",
        active: true,
      } as any)
      .returning();

    return created[0].id;
  }

  async create(data: PatientCreate) {
    const db = await createTenantDb(this.tenantId);

    // Handle gender and salutation auto-derivation
    let gender = data.gender;
    let salutation = data.salutation;

    // Auto-derive gender from salutation
    if (data.salutation === "herr" && !data.gender) {
      gender = "male";
    } else if (data.salutation === "frau" && !data.gender) {
      gender = "female";
    }

    // Auto-derive salutation from gender
    if (data.gender === "male" && !data.salutation) {
      salutation = "herr";
    } else if (data.gender === "female" && !data.salutation) {
      salutation = "frau";
    }

    const resolvedKostentraegerId = await this.resolveKostentraegerId(
      db,
      data.kostentraegerId,
      (data as any).krankenkasse
    );

    const result = await db
      .insert(patients)
      .values({
        tenantId: this.tenantId,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: gender,
        pflegeGrad: data.pflegeGrad,
        pflegeGradSince: data.pflegeGradSince,
        kostentraegerId: resolvedKostentraegerId,
        versichertenNummer: data.versichertenNummer,
        street: data.street,
        houseNumber: data.houseNumber,
        postalCode: data.postalCode,
        city: data.city,
        phone: data.phone,
        email: data.email,
        emergencyContact: data.emergencyContact as any,
        notes: data.notes,
        diagnosen: data.diagnosen as any,
        schluesselNummer: data.schluesselNummer,
        sprachPraeferenz: data.sprachPraeferenz,
        besuchsHinweise: data.besuchsHinweise,
        lat: data.lat,
        lng: data.lng,
        consentGivenAt: data.consentGivenAt ? new Date(data.consentGivenAt) : null,
        spokenLanguages: data.spokenLanguages,
        salutation: salutation,
        icdDiagnosen: data.icdDiagnosen ?? null,
        verordnungMeta: data.verordnung ?? null,
        medikamente: data.medikamente ?? null,
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .select({
        ...getTableColumns(patients),
        kostentraegerName: kostentraeger.name,
      })
      .from(patients)
      .leftJoin(kostentraeger, eq(patients.kostentraegerId, kostentraeger.id))
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .limit(1);

    return result[0];
  }

  async list(
    page: number = 1,
    limit: number = 50,
    filters?: {
      search?: string;
      status?: string;
      pflegeGrad?: string;
      kostentraegerId?: string;
      subTenantId?: string;
    }
  ) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [
      eq(patients.tenantId, this.tenantId),
      // Exclude soft-deleted records
      sql`${patients.deletedAt} IS NULL`,
    ];

    if (filters?.status) {
      whereConditions.push(eq(patients.status, filters.status as any));
    }

    if (filters?.pflegeGrad) {
      whereConditions.push(eq(patients.pflegeGrad, filters.pflegeGrad as any));
    }

    if (filters?.kostentraegerId) {
      whereConditions.push(eq(patients.kostentraegerId, filters.kostentraegerId));
    }

    if (filters?.subTenantId) {
      whereConditions.push(eq(patients.subTenantId, filters.subTenantId));
    }

    if (filters?.search) {
      // Full-text search on first_name and last_name
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`(${patients.firstName} ILIKE ${searchTerm} OR ${patients.lastName} ILIKE ${searchTerm})`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select({
          ...getTableColumns(patients),
          kostentraegerName: kostentraeger.name,
        })
        .from(patients)
        .leftJoin(kostentraeger, eq(patients.kostentraegerId, kostentraeger.id))
        .where(and(...whereConditions))
        .orderBy(desc(patients.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(patients)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async update(id: string, data: PatientUpdate) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    // Handle gender and salutation auto-derivation
    if (data.gender !== undefined || data.salutation !== undefined) {
      updateData.gender = data.gender;
      updateData.salutation = data.salutation;

      // Auto-derive gender from salutation
      if (data.salutation === "herr" && data.gender === undefined) {
        updateData.gender = "male";
      } else if (data.salutation === "frau" && data.gender === undefined) {
        updateData.gender = "female";
      }

      // Auto-derive salutation from gender
      if (data.gender === "male" && data.salutation === undefined) {
        updateData.salutation = "herr";
      } else if (data.gender === "female" && data.salutation === undefined) {
        updateData.salutation = "frau";
      }
    }

    if (data.firstName !== undefined) updateData.firstName = data.firstName;
    if (data.lastName !== undefined) updateData.lastName = data.lastName;
    if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth;
    if (data.pflegeGrad !== undefined) updateData.pflegeGrad = data.pflegeGrad;
    if (data.pflegeGradSince !== undefined) updateData.pflegeGradSince = data.pflegeGradSince;
    if (data.kostentraegerId !== undefined) updateData.kostentraegerId = data.kostentraegerId;
    if (data.versichertenNummer !== undefined)
      updateData.versichertenNummer = data.versichertenNummer;
    if (data.street !== undefined) updateData.street = data.street;
    if (data.houseNumber !== undefined) updateData.houseNumber = data.houseNumber;
    if (data.postalCode !== undefined) updateData.postalCode = data.postalCode;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.emergencyContact !== undefined) updateData.emergencyContact = data.emergencyContact;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.diagnosen !== undefined) updateData.diagnosen = data.diagnosen;
    if (data.schluesselNummer !== undefined) updateData.schluesselNummer = data.schluesselNummer;
    if (data.sprachPraeferenz !== undefined) updateData.sprachPraeferenz = data.sprachPraeferenz;
    if (data.besuchsHinweise !== undefined) updateData.besuchsHinweise = data.besuchsHinweise;
    if (data.lat !== undefined) updateData.lat = data.lat;
    if (data.lng !== undefined) updateData.lng = data.lng;
    if (data.consentGivenAt !== undefined)
      updateData.consentGivenAt = data.consentGivenAt ? new Date(data.consentGivenAt) : null;
    if (data.spokenLanguages !== undefined) updateData.spokenLanguages = data.spokenLanguages;
    if (data.versorgungsbeginn !== undefined) updateData.versorgungsbeginn = data.versorgungsbeginn;
    if (data.versorgungsende !== undefined) updateData.versorgungsende = data.versorgungsende;
    if (data.kostentraegerSelbstanteil !== undefined)
      updateData.kostentraegerSelbstanteil = data.kostentraegerSelbstanteil;
    if (data.icdDiagnosen !== undefined) updateData.icdDiagnosen = data.icdDiagnosen;
    if (data.verordnung !== undefined) updateData.verordnungMeta = data.verordnung;
    if (data.medikamente !== undefined) updateData.medikamente = data.medikamente;

    await db
      .update(patients)
      .set(updateData)
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .returning();

    return await this.findById(id);
  }

  async softDelete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(patients)
      .set({ deletedAt: new Date() } as any)
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }
}
