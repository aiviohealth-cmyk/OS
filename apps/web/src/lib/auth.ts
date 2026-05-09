<<<<<<< HEAD
// DB role values (must match userRoleEnum in packages/db)
=======
>>>>>>> develop
export const ROLES = {
  GF: "admin",
  PDL: "coordinator",
  PFLEGEKRAFT: "caregiver",
<<<<<<< HEAD
  BILLING: "billing",
  READONLY: "readonly",
=======
>>>>>>> develop
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

<<<<<<< HEAD
export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin / GF",
  coordinator: "PDL / Koordination",
  caregiver: "Pflegekraft",
  billing: "Abrechnung",
  readonly: "Lesezugriff",
};

=======
>>>>>>> develop
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
<<<<<<< HEAD
  isDemoTenant: boolean;
}

export function getDefaultRouteForRole(role: string): string {
  if (role === ROLES.GF || role === ROLES.PDL || role === ROLES.BILLING || role === ROLES.READONLY)
    return "/dashboard";
=======
}

export interface TenantData {
  tenantId: string;
  tenantName: string;
  bundesland: string;
  ikNummer?: string;
}

export function getDefaultRouteForRole(role: string): string {
  if (role === ROLES.GF || role === ROLES.PDL) return "/dashboard";
>>>>>>> develop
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

<<<<<<< HEAD
=======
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

>>>>>>> develop
export function clearAuth(): void {
  localStorage.removeItem("auth-token");
  localStorage.removeItem("refresh-token");
  localStorage.removeItem("auth-user");
<<<<<<< HEAD
=======
  localStorage.removeItem("auth-tenant");
>>>>>>> develop
  document.cookie = "auth-token=; path=/; max-age=0";
}
