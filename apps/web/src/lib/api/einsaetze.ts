import { apiClient } from "./client";

export interface Einsatz {
  id: string;
  planId: string;
  name: string;
  timeWindow: string;
  timeWindowType: "wunsch" | "pflicht";
  wochentage: number[];
  intervall: "daily" | "custom";
  leistungen: EinsatzLeistung[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EinsatzLeistung {
  id: string;
  leistungskomplexId: string;
  leistungskomplexNr: string;
  name: string;
  minutes: number;
  amountCents: number;
}

export interface CreateEinsatzInput {
  name: string;
  timeWindow: string;
  timeWindowType: "wunsch" | "pflicht";
  wochentage: number[];
  intervall: "daily" | "custom";
  sortOrder?: number;
}

export interface AssignLeistungInput {
  leistungskomplexId: string;
  leistungskomplexNr: string;
  name: string;
  minutes: number;
  amountCents: number;
}

export interface EinsätzeResponse {
  einsaetze: Einsatz[];
}

export interface LeistungsplanungenResponse {
  id: string;
  patientId: string;
  status: "draft" | "active" | "archived";
  validFrom?: string;
  validTo?: string;
  einsaetze: Einsatz[];
}

export async function getEinsaetze(patientId: string, planId: string): Promise<Einsatz[]> {
  const response = await apiClient.get<LeistungsplanungenResponse>(
    `/v1/kv/patients/${patientId}/leistungsplanungen/${planId}`
  );
  return response.einsaetze || [];
}

export async function createEinsatz(
  patientId: string,
  planId: string,
  data: CreateEinsatzInput
): Promise<Einsatz> {
  return apiClient.post<Einsatz>(
    `/v1/kv/patients/${patientId}/leistungsplanungen/${planId}/einsaetze`,
    data
  );
}

export async function updateEinsatz(
  einsatzId: string,
  data: Partial<CreateEinsatzInput>
): Promise<Einsatz> {
  return apiClient.patch<Einsatz>(`/v1/kv/einsaetze/${einsatzId}`, data);
}

export async function deleteEinsatz(einsatzId: string): Promise<void> {
  return apiClient.delete(`/v1/kv/einsaetze/${einsatzId}`);
}

export async function assignLeistung(
  einsatzId: string,
  data: AssignLeistungInput
): Promise<EinsatzLeistung> {
  return apiClient.post<EinsatzLeistung>(`/v1/kv/einsaetze/${einsatzId}/leistungen`, data);
}

export async function removeLeistung(einsatzId: string, leistungId: string): Promise<void> {
  return apiClient.delete(`/v1/kv/einsaetze/${einsatzId}/leistungen/${leistungId}`);
}

export async function activatePlan(
  patientId: string,
  planId: string
): Promise<LeistungsplanungenResponse> {
  return apiClient.post<LeistungsplanungenResponse>(
    `/v1/kv/patients/${patientId}/leistungsplanungen/${planId}/activate`,
    {}
  );
}

export interface Leistungskomplex {
  id: string;
  nr: string;
  name: string;
  minutes: number;
  amountCents: number;
  bundesland: string;
}

export async function getLeistungskomplexe(bundesland: string): Promise<Leistungskomplex[]> {
  return apiClient.get<Leistungskomplex[]>(`/v1/kv/leistungskomplexe?bundesland=${bundesland}`);
}
