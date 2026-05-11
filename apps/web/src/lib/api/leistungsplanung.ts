import { apiClient } from "./client";
import type { EstimateStatus, Pflegevertrag, Estimate, Leistungsnachweis } from "./kv";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface BudgetPosition {
  type: "sgb_xi_36" | "sgb_xi_37" | "sgb_xi_39" | "sgb_xi_45b";
  label: string;
  period: "monthly" | "annual";
  budgetCents: number;
  plannedCents: number;
  usedCents: number;
  remainingCents: number;
  overBudget: boolean;
}

export interface PflegebudgetSummary {
  patientId: string;
  pflegeGrad: string;
  year: number;
  month: number;
  budgets: BudgetPosition[];
  totalPlannedCents: number;
  totalBudgetCents: number;
  overBudget: boolean;
}

export interface VertragSummary {
  id: string;
  contractNumber: string;
  patientId: string;
  status: Pflegevertrag["status"];
  validFrom: string;
  validTo?: string;
}

export interface LnwStatus {
  id: string;
  patientId: string;
  month: string; // YYYY-MM
  status: "draft" | "signed" | "submitted" | "billed";
  hours: number;
  amountCents: number;
}

// ─── API Functions ────────────────────────────────────────────────────────────

export async function getPflegebudgetSummary(
  patientId: string,
  year: number,
  month: number
): Promise<PflegebudgetSummary> {
  return apiClient.get<PflegebudgetSummary>(
    `/v1/kv/patients/${patientId}/pflegebudgets?year=${year}&month=${month}`
  );
}

export async function getLeistungsplanungen(patientId: string): Promise<Estimate[]> {
  return apiClient.get<Estimate[]>(`/v1/kv/patients/${patientId}/leistungsplanungen`);
}

export async function getVertraegeSummary(patientId: string): Promise<VertragSummary[]> {
  return apiClient.get<VertragSummary[]>(`/v1/kv/patients/${patientId}/vertraege-summary`);
}

export async function getLnwStatus(
  patientId: string,
  year?: number,
  month?: number
): Promise<LnwStatus[]> {
  const params = new URLSearchParams();
  if (year) params.set("year", String(year));
  if (month) params.set("month", String(month));
  return apiClient.get<LnwStatus[]>(`/v1/kv/patients/${patientId}/lnw-status?${params}`);
}
