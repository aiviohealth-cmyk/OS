import { apiClient } from "@/lib/api/client";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roleShortcode?: string;
  roleLabel?: string;
  scopeLevel: "group" | "tenant" | "sub_tenant";
  subTenantIds: string[];
  // Qualifications & routing
  qualifications?: string[] | null;
  primaryQualification?: string | null;
  primaryQualificationShortcode?: {
    code: string;
    langform: string;
    pillColorFamily?: string | null;
    pillTextColor?: string | null;
    pillBgColor?: string | null;
    pillBgTint?: string | null;
  } | null;
  driverLicenseClass?: string | null;
  languages?: string[] | null;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  // Personal
  salutation?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  mobilePhone?: string | null;
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  } | null;
  // Address
  street?: string | null;
  houseNumber?: string | null;
  postalCode?: string | null;
  city?: string | null;
  // Employment
  employmentType?: string | null;
  weeklyHours?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string | null;
  // Payroll
  taxId?: string | null;
  socialSecurityNumber?: string | null;
  taxClass?: string | null;
  religiousAffiliation?: string | null;
  healthInsurance?: string | null;
  iban?: string | null;
  bic?: string | null;
  grossSalaryCents?: number | null;
  hourlyRate?: number | null;
  costCenter?: string | null;
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  role: "admin" | "coordinator" | "caregiver" | "billing" | "readonly" | "pflegehilfe";
  scopeLevel?: "group" | "tenant" | "sub_tenant";
  subTenantIds?: string[];
}

export async function getUsers(): Promise<User[]> {
  const response = await apiClient.get<{ data: User[] }>("/api/v1/users");
  return response.data;
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const response = await apiClient.post<{ data: User }>("/api/v1/users", input);
  return response.data;
}

export async function updateUserScope(
  userId: string,
  scopeLevel: User["scopeLevel"],
  subTenantIds: string[]
): Promise<void> {
  await apiClient.put(`/api/v1/users/${userId}/scope`, {
    scopeLevel,
    subTenantIds,
  });
}

export interface UpdateUserStaffInput {
  // Qualifications & routing
  primaryQualification?: string;
  driverLicenseClass?: string;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  languages?: string[];
  // Personal
  salutation?: "herr" | "frau" | "divers" | "keine_angabe" | null;
  dateOfBirth?: string | null;
  gender?: "male" | "female" | "other" | null;
  phone?: string | null;
  mobilePhone?: string | null;
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  } | null;
  // Address
  street?: string | null;
  houseNumber?: string | null;
  postalCode?: string | null;
  city?: string | null;
  // Employment
  employmentType?: "vollzeit" | "teilzeit" | "minijob" | "freelance";
  weeklyHours?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: "active" | "inactive" | "on_leave";
  // Payroll
  taxId?: string | null;
  socialSecurityNumber?: string | null;
  taxClass?: "1" | "2" | "3" | "4" | "5" | "6" | null;
  religiousAffiliation?: string | null;
  healthInsurance?: string | null;
  iban?: string | null;
  bic?: string | null;
  grossSalaryCents?: number | null;
  hourlyRate?: number | null;
  costCenter?: string | null;
}

export async function updateUserStaff(
  userId: string,
  data: UpdateUserStaffInput
): Promise<Partial<User> & { id: string }> {
  const response = await apiClient.patch<{
    data: Partial<User> & { id: string };
  }>(`/api/v1/users/${userId}/staff`, data);
  return response.data;
}

export async function updateUserRoles(
  userId: string,
  role: string
): Promise<{
  userId: string;
  roles: string[];
  updatedAt: string;
}> {
  const response = await apiClient.patch<{
    data: {
      userId: string;
      roles: string[];
      updatedAt: string;
    };
  }>(`/api/v1/users/${userId}/roles`, { roles: [role] });
  return response.data;
}
