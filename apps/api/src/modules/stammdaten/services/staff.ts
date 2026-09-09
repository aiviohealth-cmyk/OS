import {
  type TenantId,
  createTenantDb,
  staff,
  employeeQualifications,
  qualifications,
} from "@orai/db";
import { and, desc, eq, sql } from "@orai/db";
import type { StaffCreate, StaffUpdate } from "../../../schemas/stammdaten.js";
import { applyStaffAutoDerivation } from "./gender-salutation.service.js";

export class StaffService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  /**
   * Filter sensitive fields based on user role
   * Only admin and coordinator can see IBAN, BIC, and social security number
   */
  private filterSensitiveFields(staffMember: any, userRole?: string): any {
    if (!staffMember) return staffMember;

    const allowedRoles = ["admin", "coordinator"];
    const canSeeSensitive = allowedRoles.includes(userRole || "");

    if (!canSeeSensitive) {
      const { iban, bic, socialSecurityNumber, ...rest } = staffMember;
      return rest;
    }

    return staffMember;
  }

  async create(data: StaffCreate) {
    const db = await createTenantDb(this.tenantId);

    // biome-ignore lint/style/noParameterAssign: auto-derive applied once at entry
    data = applyStaffAutoDerivation(data) as StaffCreate;

    const result = await db
      .insert(staff)
      .values({
        tenantId: this.tenantId,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        phone: data.phone,
        email: data.email,
        street: data.street,
        houseNumber: data.houseNumber,
        postalCode: data.postalCode,
        city: data.city,
        qualifications: data.qualifications,
        employmentType: data.employmentType,
        weeklyHours: data.weeklyHours,
        startDate: data.startDate,
        endDate: data.endDate,
        availability: data.availability as any,
        salutation: data.salutation as any,
        mobilePhone: data.mobilePhone,
        handzeichen: data.handzeichen,
        emergencyContact: data.emergencyContact as any,
        taxId: data.taxId,
        socialSecurityNumber: data.socialSecurityNumber,
        taxClass: data.taxClass as any,
        religiousAffiliation: data.religiousAffiliation as any,
        healthInsurance: data.healthInsurance,
        iban: data.iban,
        bic: data.bic,
        grossSalaryCents: data.grossSalaryCents,
        hourlyRate: data.hourlyRate,
        costCenter: data.costCenter,
        status: "active",
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string, userRole?: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db.query.staff.findFirst({
      where: and(eq(staff.id, id), eq(staff.tenantId, this.tenantId)),
    });

    if (!result) return null;

    const catalogQuals = await db
      .select({
        id: employeeQualifications.id,
        qualificationId: employeeQualifications.qualificationId,
        name: qualifications.name,
        shortcode: qualifications.shortcode,
        category: qualifications.category,
      })
      .from(employeeQualifications)
      .innerJoin(qualifications, eq(employeeQualifications.qualificationId, qualifications.id))
      .where(
        and(
          eq(employeeQualifications.staffId, id),
          eq(employeeQualifications.tenantId, this.tenantId)
        )
      );

    return this.filterSensitiveFields({ ...result, catalogQualifications: catalogQuals }, userRole);
  }

  async list(
    page: number = 1,
    limit: number = 50,
    filters?: {
      search?: string;
      status?: string;
      employmentType?: string;
    },
    userRole?: string
  ) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [
      eq(staff.tenantId, this.tenantId),
      sql`${staff.deletedAt} IS NULL`,
    ];

    if (filters?.status) {
      whereConditions.push(eq(staff.status, filters.status as any));
    }

    if (filters?.employmentType) {
      whereConditions.push(eq(staff.employmentType, filters.employmentType as any));
    }

    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`${staff.firstName} ILIKE ${searchTerm} OR ${staff.lastName} ILIKE ${searchTerm}`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(staff)
        .where(and(...whereConditions))
        .orderBy(desc(staff.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(staff)
        .where(and(...whereConditions)),
    ]);

    const staffIds = data.map((s: any) => s.id);

    const qualMap = new Map<
      string,
      Array<{
        id: string;
        qualificationId: string;
        name: string;
        shortcode: string | null;
        category: string;
      }>
    >();
    if (staffIds.length > 0) {
      const allQuals = await db
        .select({
          staffId: employeeQualifications.staffId,
          id: employeeQualifications.id,
          qualificationId: employeeQualifications.qualificationId,
          name: qualifications.name,
          shortcode: qualifications.shortcode,
          category: qualifications.category,
        })
        .from(employeeQualifications)
        .innerJoin(qualifications, eq(employeeQualifications.qualificationId, qualifications.id))
        .where(
          and(
            sql`${employeeQualifications.staffId} = ANY(ARRAY[${sql.join(
              staffIds.map((id: string) => sql`${id}::text`),
              sql`, `
            )}])`,
            eq(employeeQualifications.tenantId, this.tenantId)
          )
        );

      for (const q of allQuals) {
        if (!qualMap.has(q.staffId)) qualMap.set(q.staffId, []);
        qualMap.get(q.staffId)!.push({
          id: q.id,
          qualificationId: q.qualificationId,
          name: q.name,
          shortcode: q.shortcode,
          category: q.category,
        });
      }
    }

    const filteredData = data.map((staffMember: any) => {
      const enriched = {
        ...staffMember,
        catalogQualifications: qualMap.get(staffMember.id) ?? [],
      };
      return this.filterSensitiveFields(enriched, userRole);
    });

    return {
      data: filteredData,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async update(id: string, data: StaffUpdate) {
    const db = await createTenantDb(this.tenantId);

    // Apply auto-derivation before building update data
    const derivedData = applyStaffAutoDerivation({
      ...data,
      salutation: data.salutation,
    });

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.dateOfBirth) updateData.dateOfBirth = data.dateOfBirth;
    if (data.gender !== undefined) updateData.gender = derivedData.gender;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.street !== undefined) updateData.street = data.street;
    if (data.houseNumber !== undefined) updateData.houseNumber = data.houseNumber;
    if (data.postalCode !== undefined) updateData.postalCode = data.postalCode;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.qualifications !== undefined) updateData.qualifications = data.qualifications;
    if (data.employmentType !== undefined) updateData.employmentType = data.employmentType;
    if (data.weeklyHours !== undefined) updateData.weeklyHours = data.weeklyHours;
    if (data.startDate !== undefined) updateData.startDate = data.startDate;
    if (data.endDate !== undefined) updateData.endDate = data.endDate;
    if (data.availability !== undefined) updateData.availability = data.availability;
    if (data.salutation !== undefined) updateData.salutation = derivedData.salutation;
    if (data.mobilePhone !== undefined) updateData.mobilePhone = data.mobilePhone;
    if (data.handzeichen !== undefined) updateData.handzeichen = data.handzeichen;
    if (data.emergencyContact !== undefined) updateData.emergencyContact = data.emergencyContact;
    if (data.taxId !== undefined) updateData.taxId = data.taxId;
    if (data.socialSecurityNumber !== undefined)
      updateData.socialSecurityNumber = data.socialSecurityNumber;
    if (data.taxClass !== undefined) updateData.taxClass = data.taxClass;
    if (data.religiousAffiliation !== undefined)
      updateData.religiousAffiliation = data.religiousAffiliation;
    if (data.healthInsurance !== undefined) updateData.healthInsurance = data.healthInsurance;
    if (data.iban !== undefined) updateData.iban = data.iban;
    if (data.bic !== undefined) updateData.bic = data.bic;
    if (data.grossSalaryCents !== undefined) updateData.grossSalaryCents = data.grossSalaryCents;
    if (data.hourlyRate !== undefined) updateData.hourlyRate = data.hourlyRate;
    if (data.costCenter !== undefined) updateData.costCenter = data.costCenter;

    const result = await db
      .update(staff)
      .set(updateData)
      .where(and(eq(staff.id, id), eq(staff.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async updateAvailability(
    id: string,
    availability: Record<string, Array<{ start: string; end: string }>>
  ) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(staff)
      .set({ availability: availability as any, updatedAt: new Date() } as any)
      .where(and(eq(staff.id, id), eq(staff.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async softDelete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(staff)
      .set({ deletedAt: new Date() } as any)
      .where(and(eq(staff.id, id), eq(staff.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }
}
