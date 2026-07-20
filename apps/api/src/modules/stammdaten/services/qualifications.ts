import {
  type TenantId,
  createTenantDb,
  qualifications,
  employeeQualifications,
  employeeQualificationDocuments,
} from "@orai/db";
import { and, eq, sql } from "@orai/db";

export interface QualificationCatalogItem {
  id: string;
  bundesland: string;
  name: string;
  description: string | null;
  category: string;
  recommendedVollkostensatzEurPerHour: number | null;
}

export interface StaffQualificationWithDetails {
  id: string;
  staffId: string;
  qualificationId: string;
  qualificationName: string;
  qualificationDescription: string | null;
  bundesland: string;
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

    const result = await db
      .select()
      .from(qualifications)
      .where(bundesland ? eq(qualifications.bundesland, bundesland as any) : undefined)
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
    }));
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
        bundesland: qualifications.bundesland,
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
