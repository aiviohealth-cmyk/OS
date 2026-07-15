import { apiClient } from "./client";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type PflegeGrad = "pg0" | "pg1" | "pg2" | "pg3" | "pg4" | "pg5";

export interface PflegegradVerlauf {
  id: string;
  patientId: string;
  pflegeGrad: PflegeGrad;
  gueltigAb: string; // ISO date string
  gueltigBis?: string | null; // ISO date string or null (null = aktuell)
  createdAt: string;
}

export interface CreatePflegegradVerlaufInput {
  pflegeGrad: PflegeGrad;
  gueltigAb: string;
  gueltigBis?: string | null;
}

export interface UpdatePflegegradVerlaufInput {
  gueltigAb?: string;
  gueltigBis?: string | null;
  pflegeGrad?: PflegeGrad;
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * Get all Pflegegrad-Verlauf entries for a patient
 */
export async function getPflegegradVerlauf(patientId: string): Promise<PflegegradVerlauf[]> {
  const result = await apiClient.get<{ data: PflegegradVerlauf[] }>(
    `/api/v1/patients/${patientId}/pflegegrad-verlauf`
  );
  return result.data ?? [];
}

/**
 * Create a new Pflegegrad-Verlauf entry
 */
export async function createPflegegradVerlauf(
  patientId: string,
  data: CreatePflegegradVerlaufInput
): Promise<PflegegradVerlauf> {
  return apiClient.post<PflegegradVerlauf>(
    `/api/v1/patients/${patientId}/pflegegrad-verlauf`,
    data
  );
}

/**
 * Update an existing Pflegegrad-Verlauf entry
 */
export async function updatePflegegradVerlauf(
  patientId: string,
  verlaufId: string,
  data: UpdatePflegegradVerlaufInput
): Promise<PflegegradVerlauf> {
  return apiClient.patch<PflegegradVerlauf>(
    `/api/v1/patients/${patientId}/pflegegrad-verlauf/${verlaufId}`,
    data
  );
}

// ─── Kostenträger List ────────────────────────────────────────────────────────

export interface KostentraegerListItem {
  id: string;
  name: string;
  ikNummer?: string;
  typ?: string;
}

export async function getKostentraegerList(): Promise<KostentraegerListItem[]> {
  const res = await apiClient.get<{ data: KostentraegerListItem[] } | KostentraegerListItem[]>(
    "/v1/kostentraeger"
  );
  return Array.isArray(res) ? res : (res.data ?? []);
}

/**
 * Format Pflegegrad for display (e.g., "pg2" -> "Pflegegrad 2")
 */
export function formatPflegeGrad(pg: PflegeGrad | string): string {
  const num = pg.replace("pg", "PG").toUpperCase();
  return num === "PG0" ? "Kein Pflegegrad" : num;
}
