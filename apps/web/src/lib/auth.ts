// DB role values (must match userRoleEnum in packages/db)
export const ROLES = {
  GF: "admin",
  PDL: "coordinator",
  PFLEGEKRAFT: "caregiver",
  BILLING: "billing",
  READONLY: "readonly",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin / GF",
  coordinator: "PDL / Koordination",
  caregiver: "Pflegekraft",
  billing: "Abrechnung",
  readonly: "Lesezugriff",
};

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
  isDemoTenant: boolean;
}

export function getDefaultRouteForRole(role: string): string {
  if (role === ROLES.GF || role === ROLES.PDL || role === ROLES.BILLING || role === ROLES.READONLY)
    return "/dashboard";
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

export function clearAuth(): void {
  localStorage.removeItem("auth-token");
  localStorage.removeItem("refresh-token");
  localStorage.removeItem("auth-user");
  document.cookie = "auth-token=; path=/; max-age=0";
}
