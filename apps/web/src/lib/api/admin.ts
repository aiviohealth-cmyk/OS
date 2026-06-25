import { apiClient } from "./client";

export interface GkvEntry {
  id: string;
  ikNummer: string;
  name: string;
  kurzname: string;
  typ: string;
  strasse: string;
  plz: string;
  stadt: string;
  aktiv: boolean;
}

export interface DoctorEntry {
  id: string;
  lanr: string;
  vorname: string;
  nachname: string;
  fachgebiet?: string;
  praxisname?: string;
  bsnr?: string;
  strasse: string;
  plz: string;
  stadt: string;
  telefon?: string;
  bundesland: string;
  aktiv: boolean;
}

export interface Icd10Entry {
  code: string;
  beschreibung: string;
  beschreibungEn?: string;
  kapitel?: string;
  status: "active" | "deprecated";
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

interface DirectoryParams {
  page?: number;
  limit?: number;
  q?: string;
}

// GKV Directory
export async function getGkvDirectory(
  params: DirectoryParams
): Promise<PaginatedResponse<GkvEntry>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.q) searchParams.set("q", params.q);

  return apiClient.get(`/api/v1/admin/gkv-directory?${searchParams}`);
}

export async function createGkvEntry(data: Omit<GkvEntry, "id">): Promise<GkvEntry> {
  return apiClient.post("/api/v1/admin/gkv-directory", data);
}

export async function updateGkvEntry(id: string, data: Partial<GkvEntry>): Promise<GkvEntry> {
  return apiClient.patch(`/api/v1/admin/gkv-directory/${id}`, data);
}

export async function deleteGkvEntry(id: string): Promise<void> {
  return apiClient.delete(`/api/v1/admin/gkv-directory/${id}`);
}

// Doctors Directory
export async function getDoctorsDirectory(
  params: DirectoryParams
): Promise<PaginatedResponse<DoctorEntry>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.q) searchParams.set("q", params.q);

  return apiClient.get(`/api/v1/admin/doctors-directory?${searchParams}`);
}

export async function createDoctorEntry(data: Omit<DoctorEntry, "id">): Promise<DoctorEntry> {
  return apiClient.post("/api/v1/admin/doctors-directory", data);
}

export async function updateDoctorEntry(
  id: string,
  data: Partial<DoctorEntry>
): Promise<DoctorEntry> {
  return apiClient.patch(`/api/v1/admin/doctors-directory/${id}`, data);
}

export async function deleteDoctorEntry(id: string): Promise<void> {
  return apiClient.delete(`/api/v1/admin/doctors-directory/${id}`);
}

// ICD-10 Codes
export async function getIcd10Codes(
  params: DirectoryParams
): Promise<PaginatedResponse<Icd10Entry>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.q) searchParams.set("q", params.q);

  return apiClient.get(`/api/v1/admin/icd10-codes?${searchParams}`);
}

export async function createIcd10Code(data: Omit<Icd10Entry, "code">): Promise<Icd10Entry> {
  return apiClient.post("/api/v1/admin/icd10-codes", data);
}

export async function updateIcd10Code(
  code: string,
  data: Partial<Icd10Entry>
): Promise<Icd10Entry> {
  return apiClient.patch(`/api/v1/admin/icd10-codes/${code}`, data);
}

export async function deleteIcd10Code(code: string): Promise<void> {
  return apiClient.delete(`/api/v1/admin/icd10-codes/${code}`);
}

// Audit Log
export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: "create" | "update" | "delete";
  timestamp: string;
  userId: string;
  changes?: Record<string, unknown>;
}

export async function getAuditLog(params: {
  entityType: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AuditLogEntry>> {
  const searchParams = new URLSearchParams();
  searchParams.set("entityType", params.entityType);
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());

  return apiClient.get(`/api/v1/admin/audit-log?${searchParams}`);
}
