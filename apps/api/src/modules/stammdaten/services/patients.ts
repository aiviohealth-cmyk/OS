import { type TenantId, createTenantDb, kostentraeger, patients } from "@aivio/db";
import { and, desc, eq, sql } from "@aivio/db";
import { getTableColumns } from "drizzle-orm";
import type { PatientCreate, PatientUpdate } from "../../../schemas/stammdaten.js";
import { applyPatientAutoDerivation } from "./gender-salutation.service.js";

export class PatientsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: PatientCreate) {
    const db = await createTenantDb(this.tenantId);

    const derivedData = applyPatientAutoDerivation({
      ...data,
      tenantId: this.tenantId,
      salutation: data.salutation,
    });

    const result = await db
      .insert(patients)
      .values({
        tenantId: this.tenantId,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: derivedData.gender,
        pflegeGrad: data.pflegeGrad,
        pflegeGradSince: data.pflegeGradSince,
        kostentraegerId: data.kostentraegerId,
        versichertenNummer: data.versichertenNummer,
        street: data.street,
        houseNumber: data.houseNumber,
        postalCode: data.postalCode,
        city: data.city,
        phone: data.phone,
        email: data.email,
        emergencyContact: data.emergencyContact as any,
        notes: data.notes,
        lat: data.lat,
        lng: data.lng,
        consentGivenAt: data.consentGivenAt ? new Date(data.consentGivenAt) : null,
        salutation: derivedData.salutation,
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    const results = await db
      .select({
        ...getTableColumns(patients),
        kostentraegerName: kostentraeger.name,
      })
      .from(patients)
      .leftJoin(kostentraeger, eq(patients.kostentraegerId, kostentraeger.id))
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .limit(1);

    return results[0];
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

    const derivedData = applyPatientAutoDerivation({
      ...data,
      salutation: data.salutation,
    });

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.dateOfBirth) updateData.dateOfBirth = data.dateOfBirth;
    if (derivedData.gender !== undefined) updateData.gender = derivedData.gender;
    if (data.pflegeGrad) updateData.pflegeGrad = data.pflegeGrad;
    if (data.pflegeGradSince) updateData.pflegeGradSince = data.pflegeGradSince;
    if (data.kostentraegerId) updateData.kostentraegerId = data.kostentraegerId;
    if (data.versichertenNummer !== undefined)
      updateData.versichertenNummer = data.versichertenNummer;
    if (data.street) updateData.street = data.street;
    if (data.houseNumber) updateData.houseNumber = data.houseNumber;
    if (data.postalCode) updateData.postalCode = data.postalCode;
    if (data.city) updateData.city = data.city;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.emergencyContact !== undefined) updateData.emergencyContact = data.emergencyContact;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.lat !== undefined) updateData.lat = data.lat;
    if (data.lng !== undefined) updateData.lng = data.lng;
    if (data.consentGivenAt !== undefined)
      updateData.consentGivenAt = data.consentGivenAt ? new Date(data.consentGivenAt) : null;
    if (data.schluesselNummer !== undefined) updateData.schluesselNummer = data.schluesselNummer;
    if (data.sprachPraeferenz !== undefined) updateData.sprachPraeferenz = data.sprachPraeferenz;
    if (data.besuchsHinweise !== undefined) updateData.besuchsHinweise = data.besuchsHinweise;
    if (data.diagnosen !== undefined) updateData.diagnosen = data.diagnosen;
    if (data.spokenLanguages !== undefined) updateData.spokenLanguages = data.spokenLanguages;
    if (derivedData.salutation !== undefined) updateData.salutation = derivedData.salutation;

    const result = await db
      .update(patients)
      .set(updateData)
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .returning();

    return result[0];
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
