// @ts-nocheck
import { apiClient } from "./client";

export interface DocEntry {
  id: string;
  tenantId: string;
  patientId: string;
  docType: "SIS" | "CARE_PLAN" | "VISIT_NOTE" | "WOUND" | "MEDICATION" | "CUSTOM";
  templateId?: string;
  createdBy: string;
  signedBy?: string;
  signedAt?: string;
  content: Record<string, unknown>;
  status: "DRAFT" | "FINAL" | "CORRECTED" | "ARCHIVED";
  clientId?: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SisAssessment {
  id: string;
  tenantId: string;
  patientId: string;
  assessmentDate: string;
  thematicField1?: Record<string, unknown>;
  thematicField2?: Record<string, unknown>;
  thematicField3?: Record<string, unknown>;
  thematicField4?: Record<string, unknown>;
  thematicField5?: Record<string, unknown>;
  thematicField6?: Record<string, unknown>;
  individualRisk?: Record<string, unknown>;
  mainProblem?: string;
  createdBy: string;
  validatedBy?: string;
  createdAt: string;
}

export class DocumentationClient {
  // Doc Entries
  async listPatientDocuments(patientId: string, filters?: { docType?: string; status?: string }) {
    const params = new URLSearchParams();
    if (filters?.docType) params.append("docType", filters.docType);
    if (filters?.status) params.append("status", filters.status);

    const response = await apiClient.get(`/v1/patients/${patientId}/doc-entries?${params}`);
    return response.json() as Promise<{ data: DocEntry[] }>;
  }

  async createDocumentEntry(
    patientId: string,
    data: {
      docType: string;
      content: Record<string, unknown>;
      templateId?: string;
      clientId?: string;
    }
  ) {
    const response = await apiClient.post(`/v1/patients/${patientId}/doc-entries`, data);
    return response.json() as Promise<{ data: DocEntry }>;
  }

  async getDocumentEntry(entryId: string) {
    const response = await apiClient.get(`/v1/doc-entries/${entryId}`);
    return response.json() as Promise<{ data: DocEntry }>;
  }

  async updateDocumentEntry(
    entryId: string,
    data: { content?: Record<string, unknown>; status?: string }
  ) {
    const response = await apiClient.patch(`/v1/doc-entries/${entryId}`, data);
    return response.json() as Promise<{ data: DocEntry }>;
  }

  async signDocumentEntry(entryId: string) {
    const response = await apiClient.post(`/v1/doc-entries/${entryId}/sign`, {});
    return response.json() as Promise<{ data: DocEntry }>;
  }

  async deleteDocumentEntry(entryId: string) {
    const response = await apiClient.delete(`/v1/doc-entries/${entryId}`);
    return response.ok;
  }

  // Sync
  async bulkSyncEntries(entries: Array<any>) {
    const response = await apiClient.post("/v1/sync/doc-entries", { entries });
<<<<<<< HEAD
    return response.json() as Promise<{ synced: any[]; conflicts: any[]; errors: any[] }>;
=======
    return response.json() as Promise<{
      synced: any[];
      conflicts: any[];
      errors: any[];
    }>;
>>>>>>> develop
  }

  async getDeltaSync(after: Date) {
    const response = await apiClient.get(`/v1/sync/doc-entries?after=${after.toISOString()}`);
    return response.json() as Promise<{ data: DocEntry[] }>;
  }
}

export const docClient = new DocumentationClient();
