// @ts-nocheck
import { db } from "@aivio/db";
import { employeeDocuments, staff, eq, and } from "@aivio/db";
import type { EmployeeDocument } from "@aivio/db";
import {
  uploadFile,
  getPresignedUrl,
  deleteFile,
  PHOTO_BUCKET,
} from "../../documentation/services/storage.js";

export class EmployeeDocumentService {
  constructor(private tenantId: string) {}

  async list(
    filters: { staffId?: string; docType?: string } = {},
  ): Promise<EmployeeDocument[]> {
    const conditions = [eq(employeeDocuments.tenantId, this.tenantId)];
    if (filters.staffId)
      conditions.push(eq(employeeDocuments.staffId, filters.staffId));
    if (filters.docType)
      conditions.push(eq(employeeDocuments.docType, filters.docType as any));
    return db
      .select()
      .from(employeeDocuments)
      .where(and(...conditions))
      .orderBy(employeeDocuments.createdAt);
  }

  async getById(id: string): Promise<EmployeeDocument | null> {
    const [doc] = await db
      .select()
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, id),
          eq(employeeDocuments.tenantId, this.tenantId),
        ),
      );
    return doc ?? null;
  }

  async getByIdForStaff(
    id: string,
    staffId: string,
  ): Promise<EmployeeDocument | null> {
    const [doc] = await db
      .select()
      .from(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, id),
          eq(employeeDocuments.tenantId, this.tenantId),
          eq(employeeDocuments.staffId, staffId),
        ),
      );
    return doc ?? null;
  }

  async upload(params: {
    staffId: string;
    docType: EmployeeDocument["docType"];
    fileName: string;
    fileBuffer: Buffer;
    contentType: string;
    uploadedBy: string;
    year?: number;
    month?: number;
  }): Promise<EmployeeDocument> {
    // Verify staff belongs to this tenant
    const [member] = await db
      .select({ id: staff.id })
      .from(staff)
      .where(
        and(eq(staff.id, params.staffId), eq(staff.tenantId, this.tenantId)),
      );
    if (!member) throw new Error("Staff not found");

    const key = `employee-docs/${this.tenantId}/${params.staffId}/${Date.now()}-${params.fileName}`;
    await uploadFile(key, params.fileBuffer, params.contentType);

    const [doc] = await db
      .insert(employeeDocuments)
      .values({
        tenantId: this.tenantId,
        staffId: params.staffId,
        docType: params.docType,
        fileName: params.fileName,
        s3Key: key,
        contentType: params.contentType,
        fileSizeBytes: params.fileBuffer.length,
        uploadedBy: params.uploadedBy,
        year: params.year,
        month: params.month,
      })
      .returning();
    return doc!;
  }

  async getDownloadUrl(id: string): Promise<string> {
    const doc = await this.getById(id);
    if (!doc) throw new Error("Document not found");
    return getPresignedUrl(doc.s3Key, 900);
  }

  async getDownloadUrlForStaff(id: string, staffId: string): Promise<string> {
    const doc = await this.getByIdForStaff(id, staffId);
    if (!doc) throw new Error("Document not found");
    return getPresignedUrl(doc.s3Key, 900);
  }

  async delete(id: string): Promise<void> {
    const doc = await this.getById(id);
    if (!doc) throw new Error("Document not found");
    await deleteFile(doc.s3Key);
    await db
      .delete(employeeDocuments)
      .where(
        and(
          eq(employeeDocuments.id, id),
          eq(employeeDocuments.tenantId, this.tenantId),
        ),
      );
  }
}
