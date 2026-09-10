import {
  type TenantId,
  createTenantDb,
  qualifications,
  employeeQualifications,
  employeeQualificationDocuments,
  tenants,
} from "@orai/db";
import { and, eq, sql } from "@orai/db";

/**
 * Normalizes legacy 3-letter Bundesland codes to ISO-2 codes.
 * Legacy codes: NRW, HES, BAY, SAC, ANH, BAD, etc.
 * ISO-2 codes: NW, HE, BY, SN, ST, BW, etc.
 */
function normalizeBundeslandCode(raw: string): string {
  const MAP: Record<string, string> = {
    NRW: "NW", // Nordrhein-Westfalen
    HES: "HE", // Hessen
    BAY: "BY", // Bayern
    SAC: "SN", // Sachsen
    ANH: "ST", // Sachsen-Anhalt
    BAD: "BW", // Baden-Württemberg
    NDS: "NI", // Niedersachsen
    THU: "TH", // Thüringen
    BRG: "BB", // Brandenburg
    MEP: "MV", // Mecklenburg-Vorpommern
    RPF: "RP", // Rheinland-Pfalz
    SAAR: "SL", // Saarland
    SH: "SH", // Schleswig-Holstein (already ISO-2)
    HH: "HH", // Hamburg (already ISO-2)
    HB: "HB", // Bremen (already ISO-2)
    BE: "BE", // Berlin (already ISO-2)
  };

  const upper = raw.toUpperCase();
  return MAP[upper] || raw;
}

export interface QualificationCatalogItem {
  id: string;
  bundesland: string;
  name: string;
  description: string | null;
  category: string;
  recommendedVollkostensatzEurPerHour: number | null;
  isSystem: boolean;
  shortcode: string | null;
}

export interface StaffQualificationWithDetails {
  id: string;
  staffId: string;
  qualificationId: string;
  qualificationName: string;
  qualificationDescription: string | null;
  shortcode: string | null;
  bundesland: string;
  isSystem: boolean;
  assignedAt: Date;
  documentCount: number;
}

export class QualificationsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByBundesland(bundesland?: string): Promise<QualificationCatalogItem[]> {
    const db = await createTenantDb(this.tenantId);

    // If no bundesland provided, derive from tenant
    let targetBundesland = bundesland;
    if (!targetBundesland) {
      const tenant = await db.query.tenants.findFirst({
        where: eq(tenants.id, this.tenantId),
      });
      if (tenant?.bundesland) {
        targetBundesland = normalizeBundeslandCode(tenant.bundesland);
      }
    }

    // Normalize the bundesland code if provided
    const normalizedBundesland = targetBundesland
      ? normalizeBundeslandCode(targetBundesland)
      : undefined;

    const result = await db
      .select()
      .from(qualifications)
      .where(
        normalizedBundesland
          ? eq(qualifications.bundesland, normalizedBundesland as any)
          : undefined
      )
      .orderBy(qualifications.name);

    return result.map((row: any) => ({
      id: row.id as string,
      bundesland: row.bundesland as string,
      name: row.name as string,
      description: (row.description as string) ?? null,
      category: (row.category as string) ?? "berufsabschluss",
      recommendedVollkostensatzEurPerHour: (row.recommendedVollkostensatzEurPerHour ?? null) as
        | number
        | null,
      isSystem: (row.isSystem as boolean) ?? false,
      shortcode: (row.shortcode as string) ?? null,
    }));
  }

  async updateQualification(
    id: string,
    data: {
      name?: string;
      bundesland?: string;
      description?: string;
      category?: string;
      recommendedVollkostensatzEurPerHour?: number | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    const [existing] = await db
      .select()
      .from(qualifications)
      .where(eq(qualifications.id, id))
      .limit(1);

    if (!existing) {
      throw new Error("Qualification not found");
    }

    if (existing.isSystem) {
      if (data.name !== undefined || data.bundesland !== undefined) {
        throw new Error("Cannot modify name or bundesland on system qualifications");
      }
    }

    const [updated] = await db
      .update(qualifications)
      .set(data as any)
      .where(eq(qualifications.id, id))
      .returning();

    return updated ?? null;
  }

  async listStaffQualifications(staffId: string): Promise<StaffQualificationWithDetails[]> {
    const db = await createTenantDb(this.tenantId);

    const staffQuals: any[] = await db
      .select({
        id: employeeQualifications.id,
        staffId: employeeQualifications.staffId,
        qualificationId: employeeQualifications.qualificationId,
        qualificationName: qualifications.name,
        qualificationDescription: qualifications.description,
        shortcode: qualifications.shortcode,
        bundesland: qualifications.bundesland,
        isSystem: qualifications.isSystem,
        assignedAt: sql<string>`employee_qualifications.created_at`,
      })
      .from(employeeQualifications)
      .innerJoin(qualifications, eq(employeeQualifications.qualificationId, qualifications.id))
      .where(
        and(
          eq(employeeQualifications.staffId, staffId),
          eq(employeeQualifications.tenantId, this.tenantId)
        )
      );

    const result: StaffQualificationWithDetails[] = [];
    for (const qual of staffQuals) {
      const docs = await db
        .select({ id: employeeQualificationDocuments.id })
        .from(employeeQualificationDocuments)
        .where(eq(employeeQualificationDocuments.employeeQualificationId, qual.id as string));

      result.push({
        id: qual.id,
        staffId: qual.staffId,
        qualificationId: qual.qualificationId,
        qualificationName: qual.qualificationName,
        qualificationDescription: qual.qualificationDescription ?? null,
        bundesland: qual.bundesland,
        shortcode: (qual.shortcode as string) ?? null,
        isSystem: (qual.isSystem as boolean) ?? false,
        assignedAt: qual.assignedAt ?? new Date(),
        documentCount: docs.length,
      });
    }

    return result;
  }

  async assignQualification(staffId: string, qualificationId: string) {
    const db = await createTenantDb(this.tenantId);

    const [existing] = await db
      .select()
      .from(employeeQualifications)
      .where(
        and(
          eq(employeeQualifications.staffId, staffId),
          eq(employeeQualifications.qualificationId, qualificationId),
          eq(employeeQualifications.tenantId, this.tenantId)
        )
      )
      .limit(1);

    if (existing) {
      throw new Error("Qualification already assigned to staff member");
    }

    const [result] = await db
      .insert(employeeQualifications)
      .values({
        tenantId: this.tenantId,
        staffId,
        qualificationId,
      } as any)
      .returning();

    return result;
  }

  async unassignQualification(assignmentId: string) {
    const db = await createTenantDb(this.tenantId);

    const [existing] = await db
      .select()
      .from(employeeQualifications)
      .where(
        and(
          eq(employeeQualifications.id, assignmentId),
          eq(employeeQualifications.tenantId, this.tenantId)
        )
      )
      .limit(1);

    if (!existing) {
      return null;
    }

    await db
      .delete(employeeQualificationDocuments)
      .where(eq(employeeQualificationDocuments.employeeQualificationId, assignmentId));

    const [deleted] = await db
      .delete(employeeQualifications)
      .where(
        and(
          eq(employeeQualifications.id, assignmentId),
          eq(employeeQualifications.tenantId, this.tenantId)
        )
      )
      .returning();

    return deleted ?? null;
  }
}
