import { apiClient } from "@/lib/api/client";

export interface StaffMember {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth?: string | null;
  phone?: string | null;
  street?: string | null;
  houseNumber?: string | null;
  postalCode?: string | null;
  city?: string | null;
  salutation?: string | null;
  mobilePhone?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelationship?: string | null;
  emergencyContactPhone?: string | null;
  contractType?: string | null;
  weeklyHours?: number | null;
  entryDate?: string | null;
  exitDate?: string | null;
  status?: string | null;
  primaryQualification?: string | null;
  driverLicenseClass?: string | null;
  taxId?: string | null;
  socialSecurityNumber?: string | null;
  taxClass?: number | null;
  religion?: string | null;
  healthInsuranceName?: string | null;
  iban?: string | null;
  bic?: string | null;
  grossSalary?: number | null;
  qualifications?: Qualification[];
}

export interface Qualification {
  id: string;
  name: string;
  category: string;
  expiryDate?: string | null;
  certificateStorageKey?: string | null;
  certificateUrl?: string | null;
  notes?: string | null;
}

export interface QualificationInput {
  name: string;
  category: string;
  expiryDate?: string | null;
  certificateStorageKey?: string | null;
  notes?: string | null;
}

export interface StaffUpdateInput {
  salutation?: string;
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  street?: string;
  houseNumber?: string;
  postalCode?: string;
  city?: string;
  mobilePhone?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  contractType?: string;
  weeklyHours?: number;
  entryDate?: string;
  exitDate?: string;
  status?: string;
  primaryQualification?: string;
  driverLicenseClass?: string;
  taxId?: string;
  socialSecurityNumber?: string;
  taxClass?: number;
  religion?: string;
  healthInsuranceName?: string;
  iban?: string;
  bic?: string;
  grossSalary?: number;
}

export async function getStaffMember(staffId: string): Promise<StaffMember> {
  const response = await apiClient.get<{ data: StaffMember }>(`/api/v1/staff/${staffId}`);
  return response.data;
}

export async function updateStaff(staffId: string, data: StaffUpdateInput): Promise<StaffMember> {
  const response = await apiClient.patch<{ data: StaffMember }>(`/api/v1/staff/${staffId}`, data);
  return response.data;
}

export async function getStaffQualifications(staffId: string): Promise<Qualification[]> {
  const response = await apiClient.get<{ data: Qualification[] }>(
    `/api/v1/staff/${staffId}/qualifications`
  );
  return response.data;
}

export async function uploadCertificateFile(
  staffId: string,
  file: File
): Promise<{ certificateStorageKey: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("documentType", "zertifikat");

  const response = await apiClient.post<{ certificateStorageKey: string }>(
    `/api/v1/staff/${staffId}/qualifications/upload-certificate`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

export async function createStaffQualification(
  staffId: string,
  data: QualificationInput
): Promise<Qualification> {
  const response = await apiClient.post<{ data: Qualification }>(
    `/api/v1/staff/${staffId}/qualifications`,
    data
  );
  return response.data;
}

export async function deleteStaffQualification(staffId: string, qualId: string): Promise<void> {
  await apiClient.delete(`/api/v1/staff/${staffId}/qualifications/${qualId}`);
}
