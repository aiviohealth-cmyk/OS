import { apiClient } from "./client";

// ─── Enums ───────────────────────────────────────────────────────────────────

export type Leistungsart =
  | "privatleistung"
  | "sgb_xi_grundpflege"
  | "sgb_xi_behandlungspflege"
  | "sgb_xi_hauswirtschaft";

export type AnnexType = "a" | "b" | "c" | "d";

export type ContractAnnexStatus = "signed" | "revoked" | "pending";

export type EstimateStatus = "draft" | "sent" | "accepted" | "rejected" | "expired";

export type PflegevertragStatus = "draft" | "active" | "suspended" | "terminated";

export type LeistungsnachweisStatus = "draft" | "signed" | "submitted" | "billed";

export type SignerRole = "patient" | "guardian" | "staff" | "supervisor";

export type UnitType = "stunde" | "einsatz" | "monat" | "einheit";

export type Frequency = "daily" | "weekly" | "as_needed";

// ─── Domain Types ─────────────────────────────────────────────────────────────

export interface ContractAnnex {
  id: string;
  contractId: string;
  annexType: AnnexType;
  status: ContractAnnexStatus;
  validFrom: string;
  validTo?: string;
  signedAt?: string;
  revokedAt?: string;
  signerName?: string;
  deviceInfo?: string;
  changes: Array<{
    field: string;
    oldValue: any;
    newValue: any;
  }>;
  reason?: string;
  meta?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface EstimateItem {
  id: string;
  estimateId: string;
  leistungskomplexId?: string;
  description: string;
  unit: UnitType;
  priceCents: number;
  frequency: Frequency;
  unitsPerPeriod: number;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Estimate {
  id: string;
  tenantId: string;
  patientId: string;
  estimateNumber: string;
  leistungsart: Leistungsart;
  status: EstimateStatus;
  validFrom: string;
  validTo: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface EstimateWithItems extends Estimate {
  items: EstimateItem[];
}

export interface PflegevertragLeistung {
  id: string;
  pflegevertragId: string;
  estimateItemId?: string;
  leistungskomplexId?: string;
  description: string;
  unit: UnitType;
  frequency: Frequency;
  unitsPerPeriod: number;
  priceCents: number;
  position: number;
}

export interface Pflegevertrag {
  id: string;
  tenantId: string;
  estimateId: string;
  patientId: string;
  contractNumber: string;
  status: PflegevertragStatus;
  validFrom: string;
  validTo?: string;
  careGoals?: string;
  specialRequirements?: string;
  paymentTerms?: string;
  signedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PflegevertragFull extends Pflegevertrag {
  leistungen: PflegevertragLeistung[];
  signatures: DocumentSignature[];
}

export interface LeistungsnachweisItem {
  id: string;
  leistungsnachweisId: string;
  pflegevertragLeistungId?: string;
  leistungskomplexId?: string;
  description: string;
  quantity: number;
  performedAt: string;
}

export interface Leistungsnachweis {
  id: string;
  tenantId: string;
  pflegevertragId: string;
  patientId: string;
  staffId: string;
  visitId?: string;
  serviceDate: string;
  status: LeistungsnachweisStatus;
  signedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeistungsnachweisDetail extends Leistungsnachweis {
  items: LeistungsnachweisItem[];
  signatures: DocumentSignature[];
}

export interface DocumentSignature {
  id: string;
  documentType: string;
  documentId: string;
  signerName: string;
  signerRole: SignerRole;
  signatureData: string;
  signedAt: string;
  ipAddress?: string;
}

// ─── Input Types ──────────────────────────────────────────────────────────────

export interface CreateEstimateInput {
  patientId: string;
  leistungsart: Leistungsart;
  validFrom: string;
  validTo: string;
  notes?: string;
  items: Array<{
    leistungskomplexId?: string;
    description: string;
    unit?: UnitType;
    priceCents: number;
    frequency?: Frequency;
    unitsPerPeriod?: number;
    position?: number;
  }>;
}

export interface UpdateEstimateInput {
  validFrom?: string;
  validTo?: string;
  notes?: string;
}

export interface EstimateFilters {
  patientId?: string;
  status?: EstimateStatus;
  leistungsart?: Leistungsart;
  limit?: number;
  offset?: number;
}

export interface CreateContractInput {
  validFrom: string;
  validTo?: string;
  careGoals?: string;
  specialRequirements?: string;
  paymentTerms?: string;
}

export interface ContractFilters {
  patientId?: string;
  status?: PflegevertragStatus;
  limit?: number;
  offset?: number;
}

export interface SignatureInput {
  signerName: string;
  signerRole: SignerRole;
  signatureData: string;
}

export interface GenerateLnInput {
  pflegevertragId: string;
  staffId: string;
  serviceDate: string;
  visitId?: string;
  items: Array<{
    pflegevertragLeistungId?: string;
    leistungskomplexId?: string;
    description: string;
    quantity?: number;
    performedAt: string;
  }>;
}

export interface LnFilters {
  patientId?: string;
  staffId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: LeistungsnachweisStatus;
  limit?: number;
  offset?: number;
}

// ─── API Functions ────────────────────────────────────────────────────────────

export async function listAnnexes(contractId: string): Promise<ContractAnnex[]> {
  return apiClient.get<ContractAnnex[]>(`/v1/kv/contracts/${contractId}/annexes`);
}

export async function signAnnex(
  contractId: string,
  annexType: AnnexType,
  data: { signerName: string; signatureData?: string; deviceInfo?: string }
): Promise<ContractAnnex> {
  return apiClient.post<ContractAnnex>(
    `/v1/kv/contracts/${contractId}/annexes/${annexType}/sign`,
    data
  );
}

export async function revokeAnnex(id: string, reason: string): Promise<ContractAnnex> {
  return apiClient.post<ContractAnnex>(`/v1/kv/annexes/${id}/revoke`, { reason });
}

// Estimates
export async function listEstimates(filters?: EstimateFilters): Promise<Estimate[]> {
  const params = new URLSearchParams();
  if (filters?.patientId) params.set("patientId", filters.patientId);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.leistungsart) params.set("leistungsart", filters.leistungsart);
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.offset) params.set("offset", String(filters.offset));
  return apiClient.get<Estimate[]>(`/v1/kv/estimates?${params}`);
}

export async function createEstimate(data: CreateEstimateInput): Promise<Estimate> {
  return apiClient.post<Estimate>("/v1/kv/estimates", data);
}

export async function getEstimate(id: string): Promise<EstimateWithItems> {
  return apiClient.get<EstimateWithItems>(`/v1/kv/estimates/${id}`);
}

export async function updateEstimate(id: string, data: UpdateEstimateInput): Promise<Estimate> {
  return apiClient.patch<Estimate>(`/v1/kv/estimates/${id}`, data);
}

export async function deleteEstimate(id: string): Promise<void> {
  return apiClient.delete<void>(`/v1/kv/estimates/${id}`);
}

export async function sendEstimate(id: string): Promise<Estimate> {
  return apiClient.post<Estimate>(`/v1/kv/estimates/${id}/send`, {});
}

export async function acceptEstimate(id: string): Promise<Estimate> {
  return apiClient.post<Estimate>(`/v1/kv/estimates/${id}/accept`, {});
}

export async function rejectEstimate(id: string): Promise<Estimate> {
  return apiClient.post<Estimate>(`/v1/kv/estimates/${id}/reject`, {});
}

export function getEstimatePdfUrl(id: string): string {
  return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/kv/estimates/${id}/pdf`;
}

// Pflegevertraege
export async function generateContract(
  estimateId: string,
  data: CreateContractInput
): Promise<Pflegevertrag> {
  return apiClient.post<Pflegevertrag>(`/v1/kv/estimates/${estimateId}/contract`, data);
}

export async function listContracts(filters?: ContractFilters): Promise<Pflegevertrag[]> {
  const params = new URLSearchParams();
  if (filters?.patientId) params.set("patientId", filters.patientId);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.offset) params.set("offset", String(filters.offset));
  return apiClient.get<Pflegevertrag[]>(`/v1/kv/contracts?${params}`);
}

export async function getContract(id: string): Promise<PflegevertragFull> {
  return apiClient.get<PflegevertragFull>(`/v1/kv/contracts/${id}`);
}

export async function updateContract(
  id: string,
  data: Partial<CreateContractInput>
): Promise<Pflegevertrag> {
  return apiClient.patch<Pflegevertrag>(`/v1/kv/contracts/${id}`, data);
}

export async function signContract(id: string, data: SignatureInput): Promise<void> {
  return apiClient.post<void>(`/v1/kv/contracts/${id}/sign`, data);
}

export async function getAnnex(id: string): Promise<ContractAnnex> {
  const result = await apiClient.get<ContractAnnex>(`/v1/kv/annexes/${id}`);
  return {
    ...result,
    meta: result.meta ?? {},
  };
}

export async function generateTours(contractId: string): Promise<void> {
  return apiClient.post<void>(`/v1/kv/contracts/${contractId}/generate-tours`, {});
}

export function getContractPdfUrl(id: string): string {
  return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/kv/contracts/${id}/pdf`;
}

// Leistungsnachweise
export async function listServiceRecords(filters?: LnFilters): Promise<Leistungsnachweis[]> {
  const params = new URLSearchParams();
  if (filters?.patientId) params.set("patientId", filters.patientId);
  if (filters?.staffId) params.set("staffId", filters.staffId);
  if (filters?.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters?.dateTo) params.set("dateTo", filters.dateTo);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.offset) params.set("offset", String(filters.offset));
  return apiClient.get<Leistungsnachweis[]>(`/v1/kv/service-records?${params}`);
}

export async function generateServiceRecord(data: GenerateLnInput): Promise<Leistungsnachweis> {
  return apiClient.post<Leistungsnachweis>("/v1/kv/service-records/generate", data);
}

export async function getServiceRecord(id: string): Promise<LeistungsnachweisDetail> {
  return apiClient.get<LeistungsnachweisDetail>(`/v1/kv/service-records/${id}`);
}

export async function signServiceRecord(id: string, data: SignatureInput): Promise<void> {
  return apiClient.post<void>(`/v1/kv/service-records/${id}/sign`, data);
}

export function getServiceRecordPdfUrl(id: string): string {
  return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/kv/service-records/${id}/pdf`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function leistungsartLabel(la: Leistungsart): string {
  const labels: Record<Leistungsart, string> = {
    privatleistung: "Privatleistung",
    sgb_xi_grundpflege: "SGB XI – Grundpflege",
    sgb_xi_behandlungspflege: "SGB XI – Behandlungspflege",
    sgb_xi_hauswirtschaft: "SGB XI – Hauswirtschaft",
  };
  return labels[la];
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
