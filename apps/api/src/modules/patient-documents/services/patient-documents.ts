import { db } from "@aivio/db";
import { patientDocuments, patients, eq, and } from "@aivio/db";
import type { PatientDocument } from "@aivio/db";
import {
  uploadFile,
  getPresignedUrl,
  deleteFile,
  PHOTO_BUCKET,
} from "../../documentation/services/storage.js";

export class PatientDocumentService {
  constructor(private tenantId: string) {}

  async list(filters: { patientId?: string; docType?: string } = {}): Promise<PatientDocument[]> {
    const conditions = [eq(patientDocuments.tenantId, this.tenantId)];
    if (filters.patientId) conditions.push(eq(patientDocuments.patientId, filters.patientId));
    if (filters.docType) conditions.push(eq(patientDocuments.documentType, filters.docType as any));
    return db
      .select()
      .from(patientDocuments)
      .where(and(...conditions))
      .orderBy(patientDocuments.createdAt);
  }

  async getById(id: string): Promise<PatientDocument | null> {
    const [doc] = await db
      .select()
      .from(patientDocuments)
      .where(and(eq(patientDocuments.id, id), eq(patientDocuments.tenantId, this.tenantId)));
    return doc ?? null;
  }

  async getByIdForPatient(id: string, patientId: string): Promise<PatientDocument | null> {
    const [doc] = await db
      .select()
      .from(patientDocuments)
      .where(
        and(
          eq(patientDocuments.id, id),
          eq(patientDocuments.tenantId, this.tenantId),
          eq(patientDocuments.patientId, patientId)
        )
      );
    return doc ?? null;
  }

  async upload(params: {
    patientId: string;
    docType: PatientDocument["documentType"];
    fileName: string;
    fileBuffer: Buffer;
    contentType: string;
    uploadedBy: string;
    year?: number;
    month?: number;
  }): Promise<PatientDocument> {
    const [member] = await db
      .select({ id: patients.id })
      .from(patients)
      .where(and(eq(patients.id, params.patientId), eq(patients.tenantId, this.tenantId)));
    if (!member) throw new Error("Patient not found");

    const key = `patient-docs/${this.tenantId}/${params.patientId}/${Date.now()}-${params.fileName}`;
    await uploadFile(key, params.fileBuffer, params.contentType);

    const [doc] = await db
      .insert(patientDocuments)
      .values({
        tenantId: this.tenantId,
        patientId: params.patientId,
        documentType: params.docType,
        fileName: params.fileName,
        storageKey: key,
        mimeType: params.contentType,
        sizeBytes: params.fileBuffer.length,
      })
      .returning();
    return doc!;
  }

  async getDownloadUrl(id: string): Promise<string> {
    const doc = await this.getById(id);
    if (!doc) throw new Error("Document not found");
    return getPresignedUrl(doc.storageKey, 900);
  }

  async getDownloadUrlForPatient(id: string, patientId: string): Promise<string> {
    const doc = await this.getByIdForPatient(id, patientId);
    if (!doc) throw new Error("Document not found");
    return getPresignedUrl(doc.storageKey, 900);
  }

  async delete(id: string): Promise<void> {
    const doc = await this.getById(id);
    if (!doc) throw new Error("Document not found");
    await deleteFile(doc.storageKey);
    await db
      .delete(patientDocuments)
      .where(and(eq(patientDocuments.id, id), eq(patientDocuments.tenantId, this.tenantId)));
  }
}
