export type TenantId = string & { readonly __brand: "TenantId" };

export function asTenantId(id: string): TenantId {
  return id as TenantId;
}
