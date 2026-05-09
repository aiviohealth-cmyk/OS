// @ts-nocheck
import { apiClient } from "./client";

export type DunningLevel = "level1" | "level2" | "level3";
export type DunningCaseStatus = "active" | "paused" | "resolved" | "inkasso";

export interface DunningConfig {
  enabled: boolean;
  level1DaysAfterDue: number;
  level2DaysAfterDue: number;
  level3DaysAfterDue: number;
  level2FeePct: number;
}

export interface DunningEvent {
  id: string;
  dunningCaseId: string;
  level: DunningLevel;
  sentAt: string;
  channel: "email" | "post" | "inkasso";
  recipient?: string;
}

export interface DunningCase {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  kostentraegerName: string;
  amountCents: number;
  currentLevel: DunningLevel | "inkasso";
  status: DunningCaseStatus;
  nextActionAt: string | null;
  events: DunningEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface DunningDashboardStats {
  activeCases: number;
  level1Count: number;
  level2Count: number;
  inkassoCount: number;
}

class DunningClient {
  async getConfig() {
    const res = await apiClient.get("/v1/dunning/config");
    return res.json() as Promise<{ data: DunningConfig }>;
  }

  async updateConfig(config: Partial<DunningConfig>) {
    const res = await apiClient.patch("/v1/dunning/config", config);
    return res.json() as Promise<{ data: DunningConfig }>;
  }

  async getDashboardStats() {
    const res = await apiClient.get("/v1/dunning/stats");
    return res.json() as Promise<{ data: DunningDashboardStats }>;
  }

  async listCases(filters?: { status?: DunningCaseStatus }) {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);
    const res = await apiClient.get(`/v1/dunning/cases?${params}`);
    return res.json() as Promise<{ data: DunningCase[] }>;
  }

  async pauseCase(id: string) {
    const res = await apiClient.patch(`/v1/dunning/cases/${id}/pause`, {});
    return res.json() as Promise<{ data: DunningCase }>;
  }

  async resolveCase(id: string) {
    const res = await apiClient.patch(`/v1/dunning/cases/${id}/resolve`, {});
    return res.json() as Promise<{ data: DunningCase }>;
  }

  async exportInkassoCSV(): Promise<{ blob: Blob; fileName: string }> {
    const res = await apiClient.get("/v1/dunning/inkasso-export");
    const blob = await res.blob();
    const fileName =
      res.headers
        .get("content-disposition")
        ?.split("filename=")[1]
        ?.replace(/"/g, "") || "inkasso_export.csv";
    return { blob, fileName };
  }
}

export const dunningClient = new DunningClient();
