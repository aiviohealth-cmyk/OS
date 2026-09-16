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
  primaryQualificationShortcode?: {
    code: string;
    langform: string;
    pillColorFamily: string;
    pillTextColor?: string | null;
    pillBgColor?: string | null;
    pillBgTint?: string | null;
  } | null;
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

export async function getStaffList(params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<StaffMember[]> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.search) query.set("search", params.search);

  const response = await apiClient.get<{ data: StaffMember[] }>(
    `/api/v1/staff?${query.toString()}`
  );
  return response.data;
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
  return response;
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

export interface CatalogQualification {
  id: string;
  bundesland: string;
  name: string;
  description: string | null;
  category: string;
  recommendedVollkostensatzEurPerHour: number | null;
  shortcode: string | null;
}

export interface CatalogQualificationAssignment {
  id: string;
  staffId: string;
  qualificationId: string;
  qualificationName: string;
  qualificationDescription: string | null;
  bundesland: string;
  assignedAt: string;
  documentCount: number;
}

export interface QualificationDocument {
  id: string;
  employeeQualificationId: string;
  storageKey: string;
  filename: string;
  mimetype: string | null;
  uploadedAt: string;
}

export async function getCatalogQualifications(
  bundesland?: string
): Promise<CatalogQualification[]> {
  const params = bundesland ? `?bundesland=${encodeURIComponent(bundesland)}` : "";
  const response = await apiClient.get<{ data: CatalogQualification[] }>(
    `/api/v1/qualifications${params}`
  );
  return response.data;
}

export async function getStaffCatalogQualifications(
  staffId: string
): Promise<CatalogQualificationAssignment[]> {
  const response = await apiClient.get<{ data: CatalogQualificationAssignment[] }>(
    `/api/v1/staff/${staffId}/catalog-qualifications`
  );
  return response.data;
}

export async function assignCatalogQualification(
  staffId: string,
  qualificationId: string
): Promise<CatalogQualificationAssignment> {
  const response = await apiClient.post<{ data: CatalogQualificationAssignment }>(
    `/api/v1/staff/${staffId}/catalog-qualifications`,
    { qualificationId }
  );
  return response.data;
}

export async function unassignCatalogQualification(
  staffId: string,
  assignmentId: string
): Promise<void> {
  await apiClient.delete(`/api/v1/staff/${staffId}/catalog-qualifications/${assignmentId}`);
}

export async function getQualificationDocuments(
  staffId: string,
  assignmentId: string
): Promise<QualificationDocument[]> {
  const response = await apiClient.get<{ data: QualificationDocument[] }>(
    `/api/v1/staff/${staffId}/qualifications/${assignmentId}/documents`
  );
  return response.data;
}

export async function uploadQualificationDocument(
  staffId: string,
  assignmentId: string,
  file: File
): Promise<QualificationDocument> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.post<{ data: QualificationDocument }>(
    `/api/v1/staff/${staffId}/qualifications/${assignmentId}/documents`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

export async function deleteQualificationDocument(
  staffId: string,
  assignmentId: string,
  docId: string
): Promise<void> {
  await apiClient.delete(
    `/api/v1/staff/${staffId}/qualifications/${assignmentId}/documents/${docId}`
  );
}

export async function downloadQualificationDocument(
  staffId: string,
  assignmentId: string,
  docId: string
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const response = await apiClient.get<{ url: string; fileName: string; mimeType: string }>(
    `/api/v1/staff/${staffId}/qualifications/${assignmentId}/documents/${docId}/download`
  );
  return response;
}

export interface AllDocumentItem {
  kind: "personalakte" | "qualifikation_nachweis";
  id: string;
  storageKey: string;
  uploadedAt: string;
  qualificationName?: string;
  qualificationId?: string;
  assignmentId?: string;
  filename?: string;
  mimetype?: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  versionNumber?: number;
  documentType?: string;
}

export async function getAllDocuments(staffId: string): Promise<AllDocumentItem[]> {
  const response = await apiClient.get<{ data: AllDocumentItem[] }>(
    `/api/v1/staff/${staffId}/all-documents`
  );
  return response.data;
}

export interface EmployeeDocumentData {
  documentType: "arbeitsvertrag" | "lohnabrechnung" | "zeugnis" | "zertifikat" | "sonstiges";
  fileName: string;
  mimeType: string;
  data: string;
}

export interface EmployeeDocument {
  id: string;
  staffId: string;
  documentType: string;
  fileName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  versionNumber: number;
  createdAt: string;
  uploadedBy: string | null;
}

export async function uploadEmployeeDocument(
  staffId: string,
  file: File,
  documentType: EmployeeDocumentData["documentType"]
): Promise<EmployeeDocument> {
  const buffer = await file.arrayBuffer();
  const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));

  const response = await apiClient.post<{ data: EmployeeDocument }>(
    `/api/v1/staff/${staffId}/documents`,
    {
      documentType,
      fileName: file.name,
      mimeType: file.type,
      data: base64,
    }
  );
  return response.data;
}

export async function deleteEmployeeDocument(staffId: string, docId: string): Promise<void> {
  await apiClient.delete(`/api/v1/staff/${staffId}/documents/${docId}`);
}

export async function downloadEmployeeDocument(
  staffId: string,
  docId: string
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const response = await apiClient.get<{ url: string; fileName: string; mimeType: string }>(
    `/api/v1/staff/${staffId}/documents/${docId}/download`
  );
  return response;
}
