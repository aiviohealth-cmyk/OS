import { apiClient } from "./client";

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

export async function switchTenant(
  tenantId: string,
): Promise<{ token: string }> {
  return apiClient.post<{ token: string }>("/api/v1/tenants/switch", {
    tenantId,
  });
}
