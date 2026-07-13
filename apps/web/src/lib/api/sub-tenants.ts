import { apiClient } from "@/lib/api/client";

export interface SubTenantAddress {
  strasse?: string;
  plz?: string;
  ort?: string;
}

export interface SubTenant {
  id: string;
  name: string;
  address: SubTenantAddress | null;
  contactPerson: string | null;
  phoneNumber: string | null;
  email: string | null;
  rechtsform: string | null;
  ikNummer: string | null;
  type: "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";
  description: string | null;
  status: "draft" | "active" | "inactive";
  stats: {
    employees: number;
    patients: number;
    tours: number;
    kvClaims: number;
  };
}

export interface SubTenantSwitchResult {
  token: string;
  subTenant: SubTenant;
}

export async function getSubTenants(): Promise<SubTenant[]> {
  const response = await apiClient.get<{ data: SubTenant[] }>(
    "/api/v1/sub-tenants?status=all&includeStats=true"
  );
  return response.data;
}

export async function switchSubTenant(subTenantId: string): Promise<SubTenantSwitchResult> {
  return apiClient.post<SubTenantSwitchResult>(`/api/v1/sub-tenants/${subTenantId}/switch`, {});
}

export async function createSubTenant(input: {
  name: string;
  tenantId: string;
  type?: SubTenant["type"];
  description?: string;
  status?: SubTenant["status"];
  rechtsform?: string | null;
  ikNummer?: string | null;
  address?: SubTenantAddress | null;
  phoneNumber?: string | null;
  email?: string | null;
  contactPerson?: string | null;
}): Promise<SubTenant> {
  return apiClient.post<SubTenant>("/api/v1/sub-tenants", input);
}

export async function updateSubTenant(
  id: string,
  input: {
    name?: string;
    status?: "draft" | "active" | "inactive";
    rechtsform?: string | null;
    ikNummer?: string | null;
    address?: SubTenantAddress | null;
    phoneNumber?: string | null;
    email?: string | null;
    contactPerson?: string | null;
  }
): Promise<SubTenant> {
  return apiClient.patch<SubTenant>(`/api/v1/sub-tenants/${id}`, input);
}

export async function deleteSubTenant(id: string): Promise<void> {
  await apiClient.delete<unknown>(`/api/v1/sub-tenants/${id}`);
}

export interface DeleteTarget {
  id: string;
  name: string;
  isActive?: boolean;
}

export async function getDeleteTargets(mandantId: string): Promise<DeleteTarget[]> {
  const response = await apiClient.get<{ data: DeleteTarget[] }>(
    `/api/v1/mandanten/${mandantId}/teilmandanten/delete-targets`
  );
  return response.data;
}

export async function deleteSubTenantWithSuccessor(
  mandantId: string,
  subTenantId: string,
  successorId: string
): Promise<void> {
  await apiClient.delete(`/api/v1/mandanten/${mandantId}/teilmandanten/${subTenantId}`, {
    body: JSON.stringify({ successorId }),
  });
}

export async function deactivateTenant(mandantId: string): Promise<void> {
  await apiClient.delete(`/api/v1/mandanten/${mandantId}`);
}

export interface Holding {
  id: string;
  name: string;
  holdingName: string | null;
  holdingAddress: Record<string, unknown> | null;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

export async function getHoldings(): Promise<Holding[]> {
  return apiClient.get<Holding[]>("/api/v1/holdings");
}

export async function createHolding(input: {
  name: string;
  holdingName?: string;
  holdingAddress?: Record<string, unknown>;
}): Promise<Holding> {
  return apiClient.post<Holding>("/api/v1/holdings", input);
}

export async function createMandant(input: {
  name: string;
  holdingId: string;
  ikNummer?: string;
  bundesland?: string;
  strasse?: string;
  plz?: string;
  ort?: string;
}): Promise<Tenant> {
  return apiClient.post<Tenant>(`/api/v1/holdings/${input.holdingId}/mandanten`, {
    name: input.name,
    ikNummer: input.ikNummer,
    bundesland: input.bundesland,
    strasse: input.strasse,
    plz: input.plz,
    ort: input.ort,
  });
}

export async function updateHolding(
  id: string,
  input: {
    name?: string;
    holdingName?: string;
    holdingAddress?: Record<string, unknown>;
  }
): Promise<Holding> {
  return apiClient.patch<Holding>(`/api/v1/holdings/${id}`, input);
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  bundesland?: string;
  ikNummer?: string;
}

export async function getTenants(): Promise<Tenant[]> {
  return apiClient.get<Tenant[]>("/api/v1/tenants");
}
