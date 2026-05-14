import { apiClient } from "@/lib/api/client";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  scopeLevel: "group" | "tenant" | "sub_tenant";
  subTenantIds: string[];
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
