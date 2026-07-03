import { apiClient } from "@/lib/api/client";

export interface ProfileStaff {
  id: string;
  primaryQualification: string | null;
  driverLicenseClass: string | null;
  homeLatitude: number | null;
  homeLongitude: number | null;
  languages: string[];
  salutation: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  mobilePhone: string | null;
  emergencyContact: {
    name?: string;
    relationship?: string;
    phone?: string;
  } | null;
  street: string | null;
  houseNumber: string | null;
  postalCode: string | null;
  city: string | null;
  employmentType: string | null;
  weeklyHours: number | null;
  startDate: string | null;
  endDate: string | null;
  status: string | null;
  taxId: string | null;
  socialSecurityNumber: string | null;
  taxClass: string | null;
  religiousAffiliation: string | null;
  healthInsurance: string | null;
  iban: string | null;
  bic: string | null;
  grossSalaryCents: number | null;
  hourlyRate: number | null;
  costCenter: string | null;
}

export interface ProfileStaffUpdateInput {
  primaryQualification?: string;
  driverLicenseClass?: string;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  languages?: string[];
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
  street?: string | null;
  houseNumber?: string | null;
  postalCode?: string | null;
  city?: string | null;
  employmentType?: string;
  weeklyHours?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string;
}

export interface ProfileDocumentsResponse {
  data: {
    documents: StaffDocument[];
  };
}

export interface StaffDocument {
  id: string;
  name: string;
  type: string;
  url?: string;
  createdAt: string;
}

export async function getProfileStaff(): Promise<ProfileStaff> {
  const response = await apiClient.get<{ data: ProfileStaff }>("/api/v1/users/me/staff");
  return response.data;
}

export async function updateProfileStaff(data: ProfileStaffUpdateInput): Promise<ProfileStaff> {
  const response = await apiClient.patch<{ data: ProfileStaff }>("/api/v1/users/me/staff", data);
  return response.data;
}

export async function getProfileDocuments(): Promise<StaffDocument[]> {
  const response = await apiClient.get<{ data: StaffDocument[] }>(
    "/api/v1/users/me/staff/documents"
  );
  return response.data;
}

export interface ProfileQualification {
  id: string;
  name: string;
  category: string;
  expiryDate?: string | null;
}

export async function getProfileQualifications(staffId: string): Promise<ProfileQualification[]> {
  const response = await apiClient.get<{ data: { qualifications?: ProfileQualification[] } }>(
    `/api/v1/staff/${staffId}/qualifications`
  );
  return response.data?.qualifications || [];
}

export async function getProfileDocumentsByStaff(staffId: string): Promise<StaffDocument[]> {
  const response = await apiClient.get<{ data: { documents: StaffDocument[] } }>(
    `/api/v1/employee-documents?staffId=${staffId}`
  );
  return response.data?.documents || [];
}

export async function getProfileDocumentDownloadUrl(
  documentId: string,
  staffId: string
): Promise<string> {
  const response = await apiClient.get<{ url: string }>(
    `/api/v1/employee-documents/${documentId}/download-self/${staffId}`
  );
  return response.url;
}
