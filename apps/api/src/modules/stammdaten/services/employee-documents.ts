import { type TenantId, createTenantDb, employeeDocuments } from "@orai/db";
import { and, eq, isNull, sql } from "@orai/db";

export interface EmployeeDocumentUpload {
  staffId: string;
  documentType: "arbeitsvertrag" | "lohnabrechnung" | "zeugnis" | "zertifikat" | "sonstiges";
  fileName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId?: string | null;
  qualificationId?: string | null;
}

export class EmployeeDocumentsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listCurrent(staffId: string) {
    const db = await createTenantDb(this.tenantId);
    return db
      .select()
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId),
          isNull(employeeDocuments.supersededAt)
        )
      )
      .orderBy(employeeDocuments.createdAt);
  }

  async upload(data: EmployeeDocumentUpload) {
    const db = await createTenantDb(this.tenantId);

    // Supersede any current version with the same documentType for this staff member
    const currentVersions = await db
      .select({
        id: employeeDocuments.id,
        versionNumber: employeeDocuments.versionNumber,
      })
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, data.staffId),
          eq(employeeDocuments.documentType, data.documentType),
          isNull(employeeDocuments.supersededAt)
        )
      )
      .orderBy(sql`${employeeDocuments.versionNumber} DESC`)
      .limit(1);

    const prevVersion = currentVersions[0];
    const nextVersionNumber = prevVersion ? prevVersion.versionNumber + 1 : 1;

    if (prevVersion) {
      await db
        .update(employeeDocuments)
        .set({ supersededAt: new Date() } as any)
        .where(
          and(
            eq(employeeDocuments.id, prevVersion.id),
            eq(employeeDocuments.tenantId, this.tenantId)
          )
        );
    }

    const [doc] = await db
      .insert(employeeDocuments)
      .values({
        tenantId: this.tenantId,
        staffId: data.staffId,
        documentType: data.documentType,
        fileName: data.fileName,
        storageKey: data.storageKey,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        versionNumber: nextVersionNumber,
        uploadedByUserId: data.uploadedByUserId ?? null,
        qualificationId: data.qualificationId ?? null,
      } as any)
      .returning();

    return doc!;
  }

  async findById(docId: string, staffId: string) {
    const db = await createTenantDb(this.tenantId);
    const [doc] = await db
      .select()
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, docId),
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId)
        )
      )
      .limit(1);
    return doc ?? null;
  }

  async listVersions(docId: string, staffId: string) {
    const db = await createTenantDb(this.tenantId);

    // Get the document type of the given docId to find all versions
    const [doc] = await db
      .select({ documentType: employeeDocuments.documentType })
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, docId),
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId)
        )
      )
      .limit(1);

    if (!doc) return null;

    return db
      .select()
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId),
          eq(employeeDocuments.documentType, doc.documentType)
        )
      )
      .orderBy(sql`${employeeDocuments.versionNumber} DESC`);
  }

  async delete(docId: string, staffId: string) {
    const db = await createTenantDb(this.tenantId);
    const [doc] = await db
      .delete(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, docId),
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId)
        )
      )
      .returning();
    return doc ?? null;
  }
}
