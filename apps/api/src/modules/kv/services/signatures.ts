// @ts-nocheck
import { db } from "@aivio/db";
import {
  documentSignatures,
  type DocumentSignature,
  NewDocumentSignature,
} from "@aivio/db";
import { eq, and } from "@aivio/db";

type CreateInput = {
  documentType: "estimate" | "pflegevertrag" | "leistungsnachweis";
  documentId: string;
  signerName: string;
  signerRole: "patient" | "guardian" | "staff" | "supervisor";
  signatureData: string;
};

export class SignaturesService {
  constructor(private tenantId: string) {}

  async create(
    input: CreateInput,
    signerUserId?: string,
    ipAddress?: string,
  ): Promise<DocumentSignature> {
    const [sig] = await db
      .insert(documentSignatures)
      .values({
        tenantId: this.tenantId,
        documentType: input.documentType,
        documentId: input.documentId,
        signerName: input.signerName,
        signerRole: input.signerRole,
        signerUserId,
        signatureData: input.signatureData,
        ipAddress,
        signedAt: new Date(),
      })
      .returning();
    return sig;
  }

  async listForDocument(
    documentType: string,
    documentId: string,
  ): Promise<DocumentSignature[]> {
    return db
      .select()
      .from(documentSignatures)
      .where(
        and(
          eq(documentSignatures.tenantId, this.tenantId),
          eq(documentSignatures.documentType, documentType as any),
          eq(documentSignatures.documentId, documentId),
        ),
      )
      .orderBy(documentSignatures.signedAt);
  }
}
