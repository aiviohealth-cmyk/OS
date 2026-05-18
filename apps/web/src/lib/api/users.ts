import { apiClient } from "@/lib/api/client";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  scopeLevel: "group" | "tenant" | "sub_tenant";
  subTenantIds: string[];
  primaryQualification?: string | null;
  qualificationCategory?: string | null;
  driverLicenseClass?: string | null;
  languages?: string[] | null;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  vaccinationStatus?: string | null;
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
  await apiClient.put(`/api/v1/users/${userId}/scope`, { scopeLevel, subTenantIds });
}

export interface UpdateUserStaffInput {
  primaryQualification?: string;
  qualificationCategory?: string;
  driverLicenseClass?: string;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  languages?: string[];
  vaccinationStatus?: string;
}

export async function updateUserStaff(
  userId: string,
  data: UpdateUserStaffInput
): Promise<{
  id: string;
  primaryQualification: string | null;
  driverLicenseClass: string | null;
  homeLatitude: number | null;
  homeLongitude: number | null;
  languages: string[];
}> {
  const response = await apiClient.patch<{
    data: {
      id: string;
      primaryQualification: string | null;
      driverLicenseClass: string | null;
      homeLatitude: number | null;
      homeLongitude: number | null;
      languages: string[];
    };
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
