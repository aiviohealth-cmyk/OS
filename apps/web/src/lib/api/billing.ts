// @ts-nocheck
import { apiClient } from "./client";

// Service Records (Leistungserfassung)
export interface ServiceRecord {
  id: string;
  tenantId: string;
  patientId: string;
  staffId: string;
  lkId: string;
  performedAt: string;
  quantity: number;
  status: "draft" | "confirmed" | "billed" | "cancelled";
  confirmedBy?: string;
  confirmedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Billing Periods (Abrechnungsperioden)
export interface BillingPeriod {
  id: string;
  tenantId: string;
  year: number;
  month: number;
  status: "open" | "closed" | "submitted" | "accepted" | "rejected";
  closedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Billing Claims (Abrechnungsforderungen)
export interface BillingClaim {
  id: string;
  tenantId: string;
  patientId: string;
  billingPeriodId: string;
  kostentraegerIk: string;
  kostentraegerName: string;
  totalCents: number;
  status: "draft" | "validated" | "submitted" | "accepted" | "rejected" | "corrected";
  dtaFileId?: string;
  submittedAt?: string;
  responseAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

// Billing Positions (Einzelpositionen)
export interface BillingPosition {
  id: string;
  claimId: string;
  serviceRecordId: string;
  lkId: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
  createdAt: string;
}

// Plausibility Results (Plausibilitätsprüfungen)
export interface PlausibilityResult {
  id: string;
  claimId: string;
  ruleId: string;
  severity: "error" | "warning" | "info";
  message: string;
  affectedPositions?: string[];
  resolvedAt?: string;
  resolvedBy?: string;
  overrideReason?: string;
  createdAt: string;
}

// DTA Export (Datenträgeraustausch §302)
export interface DTAFile {
  id: string;
  tenantId: string;
  billingPeriodId: string;
  kostentraegerIk: string;
  format: "SGB5_302";
  checksum: string;
  fileSizeBytes: number;
  generatedAt: string;
}

<<<<<<< HEAD
=======
// eLNW (Elektronische Leistungsnachweise)
export interface ElnwSubmission {
  id: string;
  periodId: string;
  kostentraegerIk: string;
  kostentraegerName: string;
  status: "pending" | "submitted" | "confirmed" | "rejected";
  submittedAt?: string;
  confirmedAt?: string;
  referenceId?: string;
  errorMessage?: string;
}

// Factoring / Zahlungsziel
export interface FactoringOption {
  id: string;
  label: string;
  daysUntilPayment: number;
  feePercent: number;
}

export interface PaymentTermsConfig {
  mode: "standard" | "factoring";
  factoringOptionId?: string;
  saveAsDefault?: boolean;
}

>>>>>>> develop
export class BillingClient {
  // Service Records API
  async createServiceRecord(data: {
    patientId: string;
    staffId: string;
    lkId: string;
    performedAt: string;
    quantity?: number;
  }) {
    const response = await apiClient.post("/v1/billing/service-records", data);
    return response.json() as Promise<{ data: ServiceRecord }>;
  }

  async listServiceRecords(filters?: {
    patientId?: string;
    staffId?: string;
    status?: string;
    period?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.patientId) params.append("patientId", filters.patientId);
    if (filters?.staffId) params.append("staffId", filters.staffId);
    if (filters?.status) params.append("status", filters.status);
    if (filters?.period) params.append("period", filters.period);

    const response = await apiClient.get(`/v1/billing/service-records?${params}`);
    return response.json() as Promise<{ data: ServiceRecord[] }>;
  }

  async getServiceRecord(id: string) {
    const response = await apiClient.get(`/v1/billing/service-records/${id}`);
    return response.json() as Promise<{ data: ServiceRecord }>;
  }

  async confirmServiceRecord(id: string) {
    const response = await apiClient.patch(`/v1/billing/service-records/${id}/confirm`, {});
    return response.json() as Promise<{ data: ServiceRecord }>;
  }

  async deleteServiceRecord(id: string) {
    const response = await apiClient.delete(`/v1/billing/service-records/${id}`);
    return response.ok;
  }

  // Billing Periods API
  async closeBillingPeriod(year: number, month: number) {
    const response = await apiClient.post(`/v1/billing/periods/${year}/${month}/close`, {});
<<<<<<< HEAD
    return response.json() as Promise<{ data: BillingPeriod; claimsGenerated: number }>;
=======
    return response.json() as Promise<{
      data: BillingPeriod;
      claimsGenerated: number;
    }>;
>>>>>>> develop
  }

  async listBillingPeriods(filters?: { status?: string }) {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);

    const response = await apiClient.get(`/v1/billing/periods?${params}`);
    return response.json() as Promise<{ data: BillingPeriod[] }>;
  }

  async getBillingPeriod(id: string) {
    const response = await apiClient.get(`/v1/billing/periods/${id}`);
    return response.json() as Promise<{ data: BillingPeriod }>;
  }

  // Billing Claims API
  async listBillingClaims(filters?: {
    patientId?: string;
    periodId?: string;
    status?: string;
    kostentraegerIk?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.patientId) params.append("patientId", filters.patientId);
    if (filters?.periodId) params.append("periodId", filters.periodId);
    if (filters?.status) params.append("status", filters.status);
    if (filters?.kostentraegerIk) params.append("kostentraegerIk", filters.kostentraegerIk);

    const response = await apiClient.get(`/v1/billing/claims?${params}`);
    return response.json() as Promise<{ data: BillingClaim[] }>;
  }

  async getBillingClaim(id: string) {
    const response = await apiClient.get(`/v1/billing/claims/${id}`);
<<<<<<< HEAD
    return response.json() as Promise<{ data: BillingClaim; positions: BillingPosition[] }>;
=======
    return response.json() as Promise<{
      data: BillingClaim;
      positions: BillingPosition[];
    }>;
>>>>>>> develop
  }

  async validateClaim(id: string) {
    const response = await apiClient.post(`/v1/billing/claims/${id}/validate`, {});
<<<<<<< HEAD
    return response.json() as Promise<{ data: BillingClaim; errors: PlausibilityResult[] }>;
=======
    return response.json() as Promise<{
      data: BillingClaim;
      errors: PlausibilityResult[];
    }>;
>>>>>>> develop
  }

  async getClaimPlausibility(id: string) {
    const response = await apiClient.get(`/v1/billing/claims/${id}/plausibility`);
    return response.json() as Promise<{ data: PlausibilityResult[] }>;
  }

  async resolvePlausibilityError(claimId: string, resultId: string, overrideReason: string) {
    const response = await apiClient.post(
      `/v1/billing/claims/${claimId}/plausibility/${resultId}/resolve`,
      { overrideReason }
    );
    return response.json() as Promise<{ data: PlausibilityResult }>;
  }

  // DTA Export API
  async exportDTA(claimId: string) {
    const response = await apiClient.post(`/v1/billing/claims/${claimId}/export-dta`, {});
    // Response is a file download
    const blob = await response.blob();
    const fileName =
      response.headers.get("content-disposition")?.split("filename=")[1]?.replace(/"/g, "") ||
      "DTA_export.txt";

    return { blob, fileName };
  }

  async downloadDTAFile(dtaFileId: string) {
    const response = await apiClient.get(`/v1/billing/dta-files/${dtaFileId}/download`);
    const blob = await response.blob();
    return blob;
  }

  // Dashboard API
  async getBillingDashboard(year: number, month: number) {
    const response = await apiClient.get(`/v1/billing/dashboard?year=${year}&month=${month}`);
    return response.json() as Promise<{
      openClaims: number;
      totalBilled: number;
      errorRate: number;
      awaitingCassettes: number;
      rejectedCount: number;
    }>;
  }
<<<<<<< HEAD
=======

  // Dispatch summary
  async getDispatchSummary(periodId: string) {
    const response = await apiClient.get(`/v1/billing/periods/${periodId}/dispatch-summary`);
    return response.json() as Promise<{
      totalRevenueCents: number;
      kostentraegerCount: number;
      caseCount: number;
      positionCount: number;
      periodLabel: string;
      kostentraeger: Array<{ ik: string; name: string }>;
    }>;
  }

  // Payment Terms (Zahlungsziel)
  async getFactoringTerms() {
    const response = await apiClient.get("/v1/billing/factoring/options");
    return response.json() as Promise<{ data: FactoringOption[] }>;
  }

  async setPaymentTerms(periodId: string, terms: PaymentTermsConfig) {
    const response = await apiClient.post(`/v1/billing/periods/${periodId}/payment-terms`, terms);
    return response.json() as Promise<{ data: PaymentTermsConfig }>;
  }

  // eLNW API (Elektronische Leistungsnachweise, §105 SGB XI)
  async getElnwSubmissions(periodId: string) {
    const response = await apiClient.get(`/v1/billing/periods/${periodId}/elnw-submissions`);
    return response.json() as Promise<{ data: ElnwSubmission[] }>;
  }

  async submitElnw(periodId: string, kostentraegerIk?: string) {
    const body = kostentraegerIk ? { kostentraegerIk } : {};
    const response = await apiClient.post(`/v1/billing/periods/${periodId}/elnw-submissions`, body);
    return response.json() as Promise<{ data: ElnwSubmission[] }>;
  }

  // Batch DTA export for entire period
  async batchExportDTA(periodId: string) {
    const response = await apiClient.post(`/v1/billing/periods/${periodId}/batch-export-dta`, {});
    return response.json() as Promise<{
      jobs: Array<{ kostentraegerIk: string; claimId: string; jobId: string }>;
    }>;
  }

  async getDTABatchJob(jobId: string) {
    const response = await apiClient.get(`/v1/billing/dta-jobs/${jobId}`);
    return response.json() as Promise<{
      jobId: string;
      kostentraegerIk: string;
      status: "queued" | "processing" | "done" | "failed";
      dtaFileId?: string;
      fileName?: string;
      errorMessage?: string;
    }>;
  }

  async getLNStatus(year: number, month: number) {
    const response = await apiClient.get(`/v1/billing/ln-status?year=${year}&month=${month}`);
    return response.json() as Promise<{
      patients: LNStatusEntry[];
      summary: { ready: number; inProgress: number; incomplete: number };
    }>;
  }
}

export type LNStatus = "ready" | "inProgress" | "incomplete";

export interface LNStatusEntry {
  patientId: string;
  patientName: string;
  status: LNStatus;
  confirmedCount: number;
  expectedCount: number;
  hasPlausibilityErrors: boolean;
>>>>>>> develop
}

export const billingClient = new BillingClient();
