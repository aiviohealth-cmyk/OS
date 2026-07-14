import { type TenantId, createTenantDb, employeeQualificationDocuments } from "@orai/db";
import { and, eq } from "@orai/db";

export interface QualificationDocumentCreate {
  employeeQualificationId: string;
  storageKey: string;
  filename: string;
  mimetype?: string | null;
}

export interface QualificationDocument {
  id: string;
  employeeQualificationId: string;
  storageKey: string;
  filename: string;
  mimetype: string | null;
  uploadedAt: Date;
}

export class EmployeeQualificationDocumentsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: QualificationDocumentCreate): Promise<QualificationDocument> {
    const db = await createTenantDb(this.tenantId);

    const [doc] = await db
      .insert(employeeQualificationDocuments)
      .values({
        employeeQualificationId: data.employeeQualificationId,
        storageKey: data.storageKey,
        filename: data.filename,
        mimetype: data.mimetype ?? null,
      } as any)
      .returning();

    return doc as any;
  }

  async findById(
    id: string,
    employeeQualificationId: string
  ): Promise<QualificationDocument | null> {
    const db = await createTenantDb(this.tenantId);

    const [doc] = await db
      .select()
      .from(employeeQualificationDocuments)
      .where(
        and(
          eq(employeeQualificationDocuments.id, id),
          eq(employeeQualificationDocuments.employeeQualificationId, employeeQualificationId)
        )
      )
      .limit(1);

    return (doc as unknown as QualificationDocument) ?? null;
  }

  async findByEmployeeQualificationId(
    employeeQualificationId: string
  ): Promise<QualificationDocument[]> {
    const db = await createTenantDb(this.tenantId);

    const docs = await db
      .select()
      .from(employeeQualificationDocuments)
      .where(eq(employeeQualificationDocuments.employeeQualificationId, employeeQualificationId))
      .orderBy(employeeQualificationDocuments.uploadedAt);

    return docs as unknown as QualificationDocument[];
  }

  async delete(id: string, employeeQualificationId: string): Promise<void> {
    const db = await createTenantDb(this.tenantId);

    await db
      .delete(employeeQualificationDocuments)
      .where(
        and(
          eq(employeeQualificationDocuments.id, id),
          eq(employeeQualificationDocuments.employeeQualificationId, employeeQualificationId)
        )
      );
  }
}
