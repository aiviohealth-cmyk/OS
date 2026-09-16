export const ROLES = {
  GF: "admin",
  PDL: "coordinator",
  PFLEGEKRAFT: "caregiver",
  PFLEGEHILFE: "pflegehilfe",
  VERWALTUNG: "billing",
  SUPER_ADMIN: "super_admin",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  roleShortcode?: string;
  roleLabel?: string;
  roles: string[];
  tenantId: string;
  isDemoTenant?: boolean;
}

export interface TenantData {
  tenantId: string;
  tenantName: string;
  bundesland: string;
  ikNummer?: string;
}

export function getDefaultRouteForRole(role: string): string {
  if (role === ROLES.GF || role === ROLES.PDL) return "/dashboard";
  return "/tours";
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("auth-user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser): void {
  localStorage.setItem("auth-user", JSON.stringify(user));
}

export function getStoredTenant(): TenantData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("auth-tenant");
    return raw ? (JSON.parse(raw) as TenantData) : null;
  } catch {
    return null;
  }
}

export function setStoredTenant(tenant: TenantData): void {
  localStorage.setItem("auth-tenant", JSON.stringify(tenant));
  // keep legacy key in sync so Step3Done still works
  localStorage.setItem("onboarding-tenant-name", tenant.tenantName);
}

export function clearAuth(): void {
  localStorage.removeItem("auth-token");
  localStorage.removeItem("refresh-token");
  localStorage.removeItem("auth-user");
  localStorage.removeItem("auth-tenant");
  document.cookie = "auth-token=; path=/; max-age=0";
}
