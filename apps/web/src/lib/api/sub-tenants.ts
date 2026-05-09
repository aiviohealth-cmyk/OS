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
  const res = await apiClient.get<SubTenant[]>("/api/v1/sub-tenants?status=all&includeStats=true");
  return res.data;
}

export async function switchSubTenant(subTenantId: string): Promise<SubTenantSwitchResult> {
  const res = await apiClient.post<SubTenantSwitchResult>(
    `/api/v1/sub-tenants/${subTenantId}/switch`,
  );
  return res.data;
}
