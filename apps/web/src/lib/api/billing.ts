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
  leistungsgrundlage?: "sgb11" | "sgb5" | "privat" | "beihilfe" | "selbstzahler";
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

export class BillingClient {
  // Service Records API
  async createServiceRecord(data: {
    patientId: string;
    staffId: string;
    lkId: string;
    performedAt: string;
    quantity?: number;
  }) {
    return apiClient.post<{ data: ServiceRecord }>("/v1/billing/service-records", data);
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

    return apiClient.get<{ data: ServiceRecord[] }>(`/v1/billing/service-records?${params}`);
  }

  async getServiceRecord(id: string) {
    return apiClient.get<{ data: ServiceRecord }>(`/v1/billing/service-records/${id}`);
  }

  async confirmServiceRecord(id: string) {
    return apiClient.patch<{ data: ServiceRecord }>(
      `/v1/billing/service-records/${id}/confirm`,
      {}
    );
  }

  async deleteServiceRecord(id: string) {
    const response = await apiClient.delete(`/v1/billing/service-records/${id}`);
    return response.ok;
  }

  // Billing Periods API
  async closeBillingPeriod(year: number, month: number) {
    return apiClient.post<{
      data: BillingPeriod;
      claimsGenerated: number;
    }>(`/v1/billing/periods/${year}/${month}/close`, {});
  }

  async listBillingPeriods(filters?: { status?: string }) {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);

    return apiClient.get<{ data: BillingPeriod[] }>(`/v1/billing/periods?${params}`);
  }

  async getBillingPeriod(id: string) {
    return apiClient.get<{ data: BillingPeriod }>(`/v1/billing/periods/${id}`);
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

    return apiClient.get<{ data: BillingClaim[] }>(`/v1/billing/claims?${params}`);
  }

  async getBillingClaim(id: string) {
    return apiClient.get<{
      data: BillingClaim;
      positions: BillingPosition[];
    }>(`/v1/billing/claims/${id}`);
  }

  async validateClaim(id: string) {
    return apiClient.post<{
      data: BillingClaim;
      errors: PlausibilityResult[];
    }>(`/v1/billing/claims/${id}/validate`, {});
  }

  async getClaimPlausibility(id: string) {
    return apiClient.get<{ data: PlausibilityResult[] }>(`/v1/billing/claims/${id}/plausibility`);
  }

  async resolvePlausibilityError(claimId: string, resultId: string, overrideReason: string) {
    return apiClient.post<{ data: PlausibilityResult }>(
      `/v1/billing/claims/${claimId}/plausibility/${resultId}/resolve`,
      { overrideReason }
    );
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
    return apiClient.get<{
      openClaims: number;
      totalBilled: number;
      errorRate: number;
      awaitingCassettes: number;
      rejectedCount: number;
    }>(`/v1/billing/dashboard?year=${year}&month=${month}`);
  }

  // Sparkline data for KPI trends
  async getBillingSparkline(year: number, month: number): Promise<number[]> {
    const data = await apiClient.get<{ values: number[] }>(
      `/v1/billing/dashboard/sparkline?year=${year}&month=${month}`
    );
    return data.values || [];
  }

  // Dispatch summary
  async getDispatchSummary(periodId: string) {
    return apiClient.get<{
      totalRevenueCents: number;
      kostentraegerCount: number;
      caseCount: number;
      positionCount: number;
      periodLabel: string;
      kostentraeger: Array<{ ik: string; name: string }>;
    }>(`/v1/billing/periods/${periodId}/dispatch-summary`);
  }

  // Payment Terms (Zahlungsziel)
  async getFactoringTerms() {
    return apiClient.get<{ data: FactoringOption[] }>("/v1/billing/factoring/options");
  }

  async setPaymentTerms(periodId: string, terms: PaymentTermsConfig) {
    return apiClient.post<{ data: PaymentTermsConfig }>(
      `/v1/billing/periods/${periodId}/payment-terms`,
      terms
    );
  }

  // eLNW API (Elektronische Leistungsnachweise, §105 SGB XI)
  async getElnwSubmissions(periodId: string) {
    return apiClient.get<{ data: ElnwSubmission[] }>(
      `/v1/billing/periods/${periodId}/elnw-submissions`
    );
  }

  async submitElnw(periodId: string, kostentraegerIk?: string) {
    const body = kostentraegerIk ? { kostentraegerIk } : {};
    return apiClient.post<{ data: ElnwSubmission[] }>(
      `/v1/billing/periods/${periodId}/elnw-submissions`,
      body
    );
  }

  // Batch DTA export for entire period
  async batchExportDTA(periodId: string) {
    return apiClient.post<{
      jobs: Array<{ kostentraegerIk: string; claimId: string; jobId: string }>;
    }>(`/v1/billing/periods/${periodId}/batch-export-dta`, {});
  }

  async getDTABatchJob(jobId: string) {
    return apiClient.get<{
      jobId: string;
      kostentraegerIk: string;
      status: "queued" | "processing" | "done" | "failed";
      dtaFileId?: string;
      fileName?: string;
      errorMessage?: string;
    }>(`/v1/billing/dta-jobs/${jobId}`);
  }

  async getLNStatus(year: number, month: number) {
    return apiClient.get<{
      patients: LNStatusEntry[];
      summary: { ready: number; inProgress: number; incomplete: number };
    }>(`/v1/billing/ln-status?year=${year}&month=${month}`);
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
}

export const billingClient = new BillingClient();
