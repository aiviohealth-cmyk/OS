import { apiClient } from "./client";
import type { Pflegevertrag } from "./kv";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type LpPlanStatus = "entwurf" | "freigegeben" | "in_abrechnung";

export interface LpPlan {
  id: string;
  patientId: string;
  validFrom: string;
  validTo?: string;
  status: LpPlanStatus;
  version: number;
  notes?: string;
  carePlanId?: string;
  signatureStatus?: string;
  isCurrent?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LpEinsatz {
  id: string;
  sgbParagraf?: string;
  leistungskomplexId?: string;
  wochentagBitmask: number;
  wunschzeit?: string;
  wunschzeitTyp?: "flex" | "fix";
  reihenfolge: number;
}

export interface LpBlock {
  id: string;
  name: string;
  zeitfensterStart: string;
  zeitfensterEnd: string;
  reihenfolge: number;
  isCustom: boolean;
  einsaetze: LpEinsatz[];
}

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

export async function getLeistungsplanungen(patientId: string): Promise<LpPlan[]> {
  try {
    const res = await apiClient.get<LpPlan[]>(`/api/v1/patients/${patientId}/leistungsplanung`);
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function getLpBlocks(patientId: string, planId: string): Promise<LpBlock[]> {
  try {
    return await apiClient.get<LpBlock[]>(
      `/api/v1/patients/${patientId}/leistungsplanung/${planId}/blocks`
    );
  } catch {
    return [];
  }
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

// ─── Unverplante Leistungen ───────────────────────────────────────────────────

export type UnverplanteLeistungSource = "catalog" | "hkp_verordnung" | "manual" | "privat";
export type SgbType = "XI" | "V" | "privat";
export type BudgetArt =
  | "sachleistung"
  | "entlastungsbetrag"
  | "behandlungspflege"
  | "verhinderungspflege"
  | "privat";
export type KostentraegerType = "SGB_XI" | "SGB_V" | "SGB_XII" | "Selbstzahler";

export type WunschzeitTyp = "fix" | "flexibel" | "beliebig";

export interface UnverplanteLeistung {
  id: string;
  tenantId: string;
  leistungsplanungId: string;
  leistungskomplexId?: string;
  privatleistungId?: string;
  sourceType: UnverplanteLeistungSource;
  sourceId?: string;
  description: string;
  unitType: string;
  basePriceCents: number;
  timeMinutes?: number;
  sgbType?: SgbType;
  budgetArt?: BudgetArt;
  kostentraeger?: KostentraegerType;
  wunschzeitTyp?: WunschzeitTyp;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AddUnverplanteLeistungInput {
  leistungskomplexId?: string;
  privatleistungId?: string;
  sourceType?: UnverplanteLeistungSource;
  sourceId?: string;
  description?: string;
  unitType?: string;
  basePriceCents?: number;
  timeMinutes?: number;
  sgbType?: SgbType;
  budgetArt?: BudgetArt;
  kostentraeger?: KostentraegerType;
}

export interface LiveBudgetLine {
  labelDe: string;
  budgetCents: number;
  plannedCents: number;
  freeCents: number;
  exceeded: boolean;
}

export interface LiveBudget {
  sgb_xi_36: LiveBudgetLine;
  sgb_xi_45b: LiveBudgetLine;
  sgb_xi_37_3: LiveBudgetLine;
  sgb_v: LiveBudgetLine;
  privat: LiveBudgetLine;
}

export async function getUnverplanteLeistungen(
  patientId: string,
  planId: string
): Promise<UnverplanteLeistung[]> {
  return apiClient.get<UnverplanteLeistung[]>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/unverplante`
  );
}

export async function addUnverplanteLeistung(
  patientId: string,
  planId: string,
  input: AddUnverplanteLeistungInput
): Promise<UnverplanteLeistung> {
  return apiClient.post<UnverplanteLeistung>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/unverplante`,
    input
  );
}

export async function removeUnverplanteLeistung(
  patientId: string,
  planId: string,
  id: string
): Promise<UnverplanteLeistung> {
  return apiClient.delete<UnverplanteLeistung>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/unverplante/${id}`
  );
}

export async function updateUnverplanteLeistung(
  patientId: string,
  planId: string,
  id: string,
  input: Partial<AddUnverplanteLeistungInput>
): Promise<UnverplanteLeistung> {
  return apiClient.patch<UnverplanteLeistung>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/unverplante/${id}`,
    input
  );
}

export async function getLiveBudget(patientId: string, planId: string): Promise<LiveBudget> {
  return apiClient.get<LiveBudget>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/budget-live`
  );
}

// ─── Einsatz Assignments ──────────────────────────────────────────────────────

export interface EinsatzLeistungApiItem {
  id: string;
  unverplanteLeistungId: string;
  description: string;
  basePriceCents: number;
  timeMinutes?: number;
  sgbType?: string;
  wochentage: number[];
  sortOrder: number;
}

export interface EinsatzApiItem {
  id: string;
  einsatzKey: string;
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  sortOrder: number;
  leistungen: EinsatzLeistungApiItem[];
}

export interface EinsatzAssignmentsResponse {
  einsaetze: EinsatzApiItem[];
}

export interface EinsatzAssignmentInput {
  einsatzKey: string;
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  sortOrder: number;
  leistungen: Array<{
    unverplanteLeistungId: string;
    wochentage: number[];
    sortOrder: number;
  }>;
}

export async function getEinsatzAssignments(
  patientId: string,
  planId: string
): Promise<EinsatzAssignmentsResponse> {
  return apiClient.get<EinsatzAssignmentsResponse>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/einsatz-assignments`
  );
}

export async function putEinsatzAssignments(
  patientId: string,
  planId: string,
  body: { einsaetze: EinsatzAssignmentInput[] }
): Promise<EinsatzAssignmentsResponse> {
  return apiClient.put<EinsatzAssignmentsResponse>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/einsatz-assignments`,
    body
  );
}

// ─── Create Care Plan ─────────────────────────────────────────────────────────

export type PlanSource =
  | "sis"
  | "hkp_verordnung"
  | "pflegevertrag"
  | "kostenvoranschlag"
  | "manuell";

export interface CreateCarePlanInput {
  sisId?: string;
  hkpVerordnungId?: string;
  pflegevertragId?: string;
  kostenvoranschlagId?: string;
  planSource: PlanSource;
  validFrom: string;
  validTo?: string;
  linkedEstimateId?: string;
  manualReason?: string;
}

export async function createCarePlan(
  patientId: string,
  input: CreateCarePlanInput
): Promise<{ data: { id: string } }> {
  const res = await apiClient.post<{ id: string }>(
    `/api/v1/patients/${patientId}/leistungsplanung`,
    {
      validFrom: input.validFrom,
      validTo: input.validTo,
    }
  );
  return { data: { id: res.id } };
}

// ─── Patient Budget Summary ───────────────────────────────────────────────────

export interface BudgetCategory {
  max: number; // euros
  usedCents: number;
  remaining: number;
}

export interface PatientBudgetSummary {
  patientId: string;
  pflegegrad: number; // 0 = no pflegegrad
  year: number;
  month: number;
  sgbXi36: BudgetCategory;
  sgbXi45b: { monthly: number; usedCents: number; remaining: number };
  sgbXi39c?: BudgetCategory;
  sgbXi37?: BudgetCategory;
  privateCopay: number;
}

export async function getPatientBudgetSummary(
  patientId: string,
  year: number,
  month: number
): Promise<PatientBudgetSummary> {
  const raw = await apiClient.get<{
    pflegegrad: number;
    sgbXi36: { max: number; used: number; remaining: number };
    sgbXi45b: { monthly: number; used: number; remaining: number };
    privateCopay: number;
  }>(`/api/v1/patients/${patientId}/budget-summary?year=${year}&month=${month}`);
  return {
    patientId,
    pflegegrad: raw.pflegegrad,
    year,
    month,
    sgbXi36: {
      max: raw.sgbXi36.max,
      usedCents: raw.sgbXi36.used * 100,
      remaining: raw.sgbXi36.remaining,
    },
    sgbXi45b: {
      monthly: raw.sgbXi45b.monthly,
      usedCents: raw.sgbXi45b.used * 100,
      remaining: raw.sgbXi45b.remaining,
    },
    privateCopay: raw.privateCopay,
  };
}

// ─── Kostenträger Eigenanteil ─────────────────────────────────────────────────

export interface KostentraegerEigenanteil {
  id: string;
  patientId: string;
  kostentraegerId: string;
  kostentraegerName?: string;
  splitType: "percentage" | "threshold";
  splitValue: number;
  sortOrder: number;
}

export interface KostentraegerEigenanteilInput {
  kostentraegerId: string;
  splitType: "percentage" | "threshold";
  splitValue: number;
  sortOrder?: number;
}

export async function getKostentraegerEigenanteil(
  patientId: string
): Promise<KostentraegerEigenanteil[]> {
  return apiClient.get<KostentraegerEigenanteil[]>(
    `/api/v1/patients/${patientId}/kostentraeger-eigenanteil`
  );
}

export async function createKostentraegerEigenanteil(
  patientId: string,
  input: KostentraegerEigenanteilInput
): Promise<KostentraegerEigenanteil> {
  return apiClient.post<KostentraegerEigenanteil>(
    `/api/v1/patients/${patientId}/kostentraeger-eigenanteil`,
    input
  );
}

export async function updateKostentraegerEigenanteil(
  patientId: string,
  id: string,
  input: Partial<KostentraegerEigenanteilInput>
): Promise<KostentraegerEigenanteil> {
  return apiClient.patch<KostentraegerEigenanteil>(
    `/api/v1/patients/${patientId}/kostentraeger-eigenanteil/${id}`,
    input
  );
}

export async function deleteKostentraegerEigenanteil(patientId: string, id: string): Promise<void> {
  return apiClient.delete<void>(`/api/v1/patients/${patientId}/kostentraeger-eigenanteil/${id}`);
}

// ─── KV / Signatur / Pflegevertrag ──────────────────────────────────────────

export interface CreateKvInput {
  recipientName?: string;
  recipientEmail?: string;
  recipientType?: "patient" | "kontakt" | "other";
}

export interface KvResponse {
  token: string;
  signUrl: string;
  expiresAt: string;
}

export async function createKv(
  patientId: string,
  planId: string,
  input: CreateKvInput
): Promise<KvResponse> {
  return apiClient.post<KvResponse>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/kv`,
    input
  );
}

export async function createPflegevertrag(patientId: string, planId: string): Promise<void> {
  return apiClient.post<void>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/pflegevertrag`,
    {}
  );
}

export async function uploadSignature(patientId: string, planId: string): Promise<void> {
  return apiClient.post<void>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/signature-upload`,
    {}
  );
}

// ─── Update LP Status ────────────────────────────────────────────────────────

export interface UpdateLpStatusInput {
  status: LpPlanStatus;
}

export async function updateLpStatus(
  patientId: string,
  planId: string,
  input: UpdateLpStatusInput
): Promise<LpPlan> {
  return apiClient.patch<LpPlan>(`/api/v1/patients/${patientId}/leistungsplanung/${planId}`, input);
}

export {
  getSisAssessmentsByPatientId as getSisAssessments,
  type SisAssessment,
  type SisAssessmentListItem,
} from "./documentation";

// ─── KV / Pflegevertrag / Signatur ─────────────────────────────────────────

export interface CreateKvInput {
  recipientName?: string;
  recipientEmail?: string;
  recipientType?: "patient" | "kontakt" | "other";
}

export interface KvResponse {
  token: string;
  signUrl: string;
  expiresAt: string;
}

export async function createKv(
  patientId: string,
  planId: string,
  input: CreateKvInput
): Promise<KvResponse> {
  return apiClient.post<KvResponse>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/kv`,
    input
  );
}

export async function createPflegevertrag(patientId: string, planId: string): Promise<void> {
  return apiClient.post<void>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/pflegevertrag`,
    {}
  );
}

export async function uploadSignature(patientId: string, planId: string): Promise<void> {
  return apiClient.post<void>(
    `/api/v1/patients/${patientId}/leistungsplanung/${planId}/signature-upload`,
    {}
  );
}

// ─── Update LP Status ────────────────────────────────────────────────────────

export interface UpdateLpStatusInput {
  status: LpPlanStatus;
}

export async function updateLpStatus(
  patientId: string,
  planId: string,
  input: UpdateLpStatusInput
): Promise<LpPlan> {
  return apiClient.patch<LpPlan>(`/api/v1/patients/${patientId}/leistungsplanung/${planId}`, input);
}


// ─── Klienten Leistungsplanung Endpoints (new API) ────────────────────────────

export interface KlientenLpResponse {
  tageszeiten: {
    morgen: { blockId: string; einsaetze: KlientenEinsatz[] };
    vormittag: { blockId: string; einsaetze: KlientenEinsatz[] };
    nachmittag: { blockId: string; einsaetze: KlientenEinsatz[] };
    abend: { blockId: string; einsaetze: KlientenEinsatz[] };
    nacht: { blockId: string; einsaetze: KlientenEinsatz[] };
  };
}

export interface KlientenEinsatz {
  id: string;
  name: string;
  wunschzeit?: string;
  wunschzeitTyp?: "fix" | "flexibel";
  reihenfolge: number;
  leistungen: KlientenPosition[];
}

export interface KlientenPosition {
  id: string;
  leistungskomplexId: string;
  leistungName: string;
  menge: number;
  einheit: string;
  budgetArt: string;
  sgbParagraf?: string;
}

export interface CreateEinsatzInput {
  blockId: string;
  name: string;
  wunschzeit?: string;
  wunschzeitTyp?: "fix" | "flexibel";
  reihenfolge?: number;
}

export interface UpdateEinsatzInput {
  name?: string;
  wunschzeit?: string;
  wunschzeitTyp?: "fix" | "flexibel";
  reihenfolge?: number;
}

export interface AddPositionInput {
  leistungskomplexId: string;
  menge: number;
  einheit: string;
  budgetArt: string;
}

export interface UpdatePositionInput {
  menge?: number;
  einheit?: string;
  budgetArt?: string;
}

export interface KlientenBudget {
  id: string;
  art: string;
  label: string;
  budgetCents: number;
  usedCents: number;
  remainingCents: number;
  period: "monthly" | "annual";
}

export async function getKlientenLeistungsplanung(patientId: string): Promise<KlientenLpResponse> {
  return apiClient.get<KlientenLpResponse>(`/api/klienten/${patientId}/leistungsplanung`);
}

export async function createKlientenEinsatz(
  patientId: string,
  body: CreateEinsatzInput
): Promise<KlientenEinsatz> {
  return apiClient.post<KlientenEinsatz>(`/api/klienten/${patientId}/leistungsplanung`, body);
}

export async function updateKlientenEinsatz(
  patientId: string,
  einsatzId: string,
  body: UpdateEinsatzInput
): Promise<KlientenEinsatz> {
  return apiClient.patch<KlientenEinsatz>(
    `/api/klienten/${patientId}/leistungsplanung/${einsatzId}`,
    body
  );
}

export async function deleteKlientenEinsatz(patientId: string, einsatzId: string): Promise<void> {
  return apiClient.delete<void>(`/api/klienten/${patientId}/leistungsplanung/${einsatzId}`);
}

export async function cloneKlientenEinsatz(
  patientId: string,
  einsatzId: string
): Promise<KlientenEinsatz> {
  return apiClient.post<KlientenEinsatz>(
    `/api/klienten/${patientId}/leistungsplanung/${einsatzId}/clone`,
    {}
  );
}

export async function addPosition(
  patientId: string,
  einsatzId: string,
  body: AddPositionInput
): Promise<KlientenPosition> {
  return apiClient.post<KlientenPosition>(
    `/api/klienten/${patientId}/leistungsplanung/${einsatzId}/positionen`,
    body
  );
}

export async function updatePosition(
  patientId: string,
  einsatzId: string,
  posId: string,
  body: UpdatePositionInput
): Promise<KlientenPosition> {
  return apiClient.patch<KlientenPosition>(
    `/api/klienten/${patientId}/leistungsplanung/${einsatzId}/positionen/${posId}`,
    body
  );
}

export async function deletePosition(
  patientId: string,
  einsatzId: string,
  posId: string
): Promise<void> {
  return apiClient.delete<void>(
    `/api/klienten/${patientId}/leistungsplanung/${einsatzId}/positionen/${posId}`
  );
}

export async function getKlientenBudgets(patientId: string): Promise<KlientenBudget[]> {
  return apiClient.get<KlientenBudget[]>(`/api/klienten/${patientId}/budgets`);
}

export async function createKostenvoranschlag(
  patientId: string
): Promise<{ id: string; status: string }> {
  return apiClient.post<{ id: string; status: string }>(
    `/api/klienten/${patientId}/kostenvoranschlag`,
    {}
  );
}

export async function getKostenvoranschlaege(patientId: string): Promise<any[]> {
  return apiClient.get<any[]>(`/api/klienten/${patientId}/kostenvoranschlaege`);
}
