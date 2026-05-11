import { apiClient } from "@/lib/api/client";

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  subTenantIds: string[];
}

export async function getEmployees(): Promise<Employee[]> {
  return apiClient.get<Employee[]>("/api/v1/employees");
}
