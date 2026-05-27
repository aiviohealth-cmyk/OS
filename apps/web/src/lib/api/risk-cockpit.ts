import { apiClient } from "./client";
import type { ClientRiskProfile, RiskCockpitData } from "@/lib/types/risk-cockpit";

export async function getRiskCockpitData(): Promise<RiskCockpitData> {
  return apiClient.get<RiskCockpitData>("/api/v1/dashboards/risk-cockpit");
}

export async function getClientAssessments(clientId: string): Promise<ClientRiskProfile> {
  return apiClient.get<ClientRiskProfile>(`/api/v1/clients/${clientId}/assessments`);
}

export async function submitAssessment(
  clientId: string,
  data: {
    type: string;
    score: number;
    notes?: string;
  }
) {
  return apiClient.post(`/api/v1/clients/${clientId}/assessments`, data);
}
