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

export interface SisAssessmentListItem {
  id: string;
  patientId: string;
  label: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface CarePlan {
  id: string;
  tenantId: string;
  patientId: string;
  sisAssessmentId?: string;
  status: "entwurf" | "aktiv" | "abgeschlossen" | "archiviert";
  validFrom: string;
  validTo?: string;
  content: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getSisAssessmentsByPatientId(
  patientId: string
): Promise<SisAssessmentListItem[]> {
  const response = await apiClient.get(`/v1/patients/${patientId}/sis-assessments`);
  const json = (response as any).data || response;
  const assessments = Array.isArray(json) ? json : (json.data as SisAssessment[]);

  return assessments.map((assessment: SisAssessment) => ({
    id: assessment.id,
    patientId: assessment.patientId,
    label: `SIS vom ${new Date(assessment.assessmentDate).toLocaleDateString("de-DE")}`,
    date: assessment.assessmentDate,
    createdAt: assessment.createdAt,
    updatedAt: assessment.createdAt,
  }));
}

export async function getActiveCarePlans(patientId: string): Promise<CarePlan[]> {
  const response = await apiClient.get(`/v1/patients/${patientId}/care-plans/active`);
  const json = (response as any).data || response;
  return Array.isArray(json) ? json : [];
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
    return response.json() as Promise<{
      synced: any[];
      conflicts: any[];
      errors: any[];
    }>;
  }

  async getDeltaSync(after: Date) {
    const response = await apiClient.get(`/v1/sync/doc-entries?after=${after.toISOString()}`);
    return response.json() as Promise<{ data: DocEntry[] }>;
  }
}

export const docClient = new DocumentationClient();
