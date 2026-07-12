import { apiClient } from "@/lib/api/client";

export interface SubTenant {
  id: string;
  name: string;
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
}): Promise<SubTenant> {
  return apiClient.post<SubTenant>("/api/v1/sub-tenants", input);
}

export async function updateSubTenant(
  id: string,
  input: { name?: string; status?: "draft" | "active" | "inactive" }
): Promise<SubTenant> {
  return apiClient.patch<SubTenant>(`/api/v1/sub-tenants/${id}`, input);
}

export async function deleteSubTenant(id: string): Promise<void> {
  await apiClient.delete<unknown>(`/api/v1/sub-tenants/${id}`);
}

export interface DeleteTarget {
  id: string;
  name: string;
  type: string;
}

export async function getDeleteTargets(mandantId: string): Promise<DeleteTarget[]> {
  return apiClient.get<DeleteTarget[]>(`/api/v1/mandanten/${mandantId}/delete-targets`);
}

export async function deleteSubTenantWithSuccessor(
  subTenantId: string,
  successorId: string
): Promise<void> {
  await apiClient.post(`/api/v1/sub-tenants/${subTenantId}/delete-with-successor`, {
    successorId,
  });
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
