import { apiClient } from "./client";

// ============================================================================
// Types
// ============================================================================

export type Wochentag = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type FrequenzEinheit =
  | "taeglich"
  | "woechentlich"
  | "monatlich"
  | "pro_einsatz";
export type LeistungsplanStatus = "entwurf" | "freigegeben";
export type BudgetArt =
  | "sachleistungen"
  | "pflegegeld"
  | "entlastungsbetrag"
  | "behandlungspflege";

export interface LeistungskomplexItem {
  id: string;
  lkNumber: string;
  bezeichnung: string;
  sgbParagraph?: string;
  bundesland?: string;
}

export interface LeistungIntervall {
  wochentage: Wochentag[];
  zeitVon: string;
  zeitBis: string;
  frequenz: number;
  frequenzEinheit: FrequenzEinheit;
}

export interface LeistungItem {
  id: string;
  lkId: string;
  lk?: LeistungskomplexItem;
  intervall: LeistungIntervall;
}

export interface LeistungsplanFreigabe {
  freigegebenAm: string;
  freigegebenVon: string;
  notiz?: string;
}

export interface Leistungsplan {
  id: string;
  patientId: string;
  titel: string;
  status: LeistungsplanStatus;
  leistungen: LeistungItem[];
  freigabe?: LeistungsplanFreigabe;
  pflegegrad?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PflegebudgetBetrag {
  verplantCents: number;
  gesamtCents: number;
  ueberschritten: boolean;
}

export interface Pflegebudget {
  patientId: string;
  monat: string;
  pflegegrad: number;
  sachleistungen: PflegebudgetBetrag;
  pflegegeld: PflegebudgetBetrag;
  entlastungsbetrag: PflegebudgetBetrag;
  behandlungspflege?: PflegebudgetBetrag;
}

export interface VerordnungsParsedData {
  art: string;
  datum: string;
  arzt: string;
  diagnosen: string[];
  leistungen: string[];
  rawQrContent: string;
}

export interface VerordnungMismatchField {
  field: string;
  label: string;
  qrWert: string;
  aktuellerWert: string;
}

export interface CreateLeistungsplanData {
  patientId: string;
  titel: string;
  leistungen: Omit<LeistungItem, "id" | "lk">[];
  pflegegrad?: number;
}

export interface UpdateLeistungsplanData {
  titel?: string;
  leistungen?: Omit<LeistungItem, "id" | "lk">[];
}

export interface FreigabeData {
  notiz?: string;
}

export interface CreateVerordnungData {
  patientId: string;
  parsedData: VerordnungsParsedData;
  planId?: string;
  stammdatenOverrides?: Record<string, string>;
}

// ============================================================================
// API functions
// ============================================================================

export async function listLeistungsplaene(
  patientId: string,
): Promise<Leistungsplan[]> {
  return apiClient.get<Leistungsplan[]>(
    `/v1/patients/${patientId}/leistungsplaene`,
  );
}

export async function getLeistungsplan(planId: string): Promise<Leistungsplan> {
  return apiClient.get<Leistungsplan>(`/v1/leistungsplaene/${planId}`);
}

export async function createLeistungsplan(
  data: CreateLeistungsplanData,
): Promise<Leistungsplan> {
  return apiClient.post<Leistungsplan>("/v1/leistungsplaene", data);
}

export async function updateLeistungsplan(
  planId: string,
  data: UpdateLeistungsplanData,
): Promise<Leistungsplan> {
  return apiClient.patch<Leistungsplan>(`/v1/leistungsplaene/${planId}`, data);
}

export async function freigabeLeistungsplan(
  planId: string,
  data: FreigabeData,
): Promise<Leistungsplan> {
  return apiClient.post<Leistungsplan>(
    `/v1/leistungsplaene/${planId}/freigabe`,
    data,
  );
}

export async function revokeFreigabe(planId: string): Promise<Leistungsplan> {
  return apiClient.post<Leistungsplan>(
    `/v1/leistungsplaene/${planId}/freigabe/revoke`,
    {},
  );
}

export async function listLeistungskomplexe(
  bundesland?: string,
): Promise<LeistungskomplexItem[]> {
  const params = bundesland ? `?bundesland=${bundesland}` : "";
  return apiClient.get<LeistungskomplexItem[]>(
    `/v1/stammdaten/leistungskomplexe${params}`,
  );
}

export async function getPflegebudget(
  patientId: string,
  monat: string,
): Promise<Pflegebudget> {
  return apiClient.get<Pflegebudget>(
    `/v1/patients/${patientId}/pflegebudget?monat=${monat}`,
  );
}

export async function parseVerordnungQr(
  qrContent: string,
): Promise<{
  data: VerordnungsParsedData;
  mismatches: VerordnungMismatchField[];
}> {
  return apiClient.post<{
    data: VerordnungsParsedData;
    mismatches: VerordnungMismatchField[];
  }>("/v1/verordnungen/parse-qr", { qrContent });
}

export async function createVerordnung(
  data: CreateVerordnungData,
): Promise<{ id: string }> {
  return apiClient.post<{ id: string }>("/v1/verordnungen", data);
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export const WOCHENTAG_LABELS: Record<Wochentag, string> = {
  1: "Mo",
  2: "Di",
  3: "Mi",
  4: "Do",
  5: "Fr",
  6: "Sa",
  7: "So",
};

export const FREQUENZ_LABELS: Record<FrequenzEinheit, string> = {
  taeglich: "täglich",
  woechentlich: "wöchentlich",
  monatlich: "monatlich",
  pro_einsatz: "pro Einsatz",
};
