import { apiClient } from "./client";

export interface SkinAssessment {
  id: string;
  clientId: string;
  patientId: string;
  assessmentDate: string;
  regions: Array<{
    region: string;
    status: string;
    notes?: string;
  }> | null;
  riskFactors: Record<string, unknown> | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SkinPhoto {
  id: string;
  clientId: string;
  patientId: string;
  skinAssessmentId: string | null;
  photoUrl: string;
  takenAt: string;
  consentConfirmed: boolean;
  consentType: string | null;
  takenBy: string | null;
  createdAt: string;
}

export interface CaregiverEducation {
  id: string;
  clientId: string;
  patientId: string;
  educationDate: string;
  topic: string;
  attendee: string;
  comprehensionConfirmed: boolean;
  educatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SkinAssessmentHistory {
  assessments: SkinAssessment[];
  photos: SkinPhoto[];
}

export interface CaregiverEducationHistory {
  educations: CaregiverEducation[];
}

export async function getSkinAssessments(patientId: string) {
  const response = await apiClient.get<{ data: SkinAssessment[] }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments`
  );
  return response.data;
}

export async function createSkinAssessment(
  patientId: string,
  data: {
    clientId: string;
    assessmentDate: string;
    regions: Array<{
      region: string;
      status: string;
      notes?: string;
    }>;
    riskFactors?: Record<string, unknown>;
    createdBy: string;
  }
) {
  const response = await apiClient.post<{ data: SkinAssessment }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments`,
    data
  );
  return response.data;
}

export async function getSkinAssessmentHistory(patientId: string) {
  const response = await apiClient.get<{ data: SkinAssessmentHistory }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessment-history`
  );
  return response.data;
}

export async function uploadSkinPhoto(
  patientId: string,
  data: {
    clientId?: string;
    photoUrl: string;
    skinAssessmentId?: string;
    takenAt?: string;
    consentConfirmed: boolean;
    consentType?: string;
    takenBy?: string;
  }
) {
  const response = await apiClient.post<{ data: SkinPhoto }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments/photos`,
    data
  );
  return response.data;
}

export async function createCaregiverEducation(
  patientId: string,
  data: {
    clientId?: string;
    educationDate: string;
    topic: string;
    attendee: string;
    comprehensionConfirmed?: boolean;
    educatedBy?: string;
  }
) {
  const response = await apiClient.post<{ data: CaregiverEducation }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments/caregiver-education`,
    data
  );
  return response.data;
}

export async function getCaregiverEducations(
  patientId: string
): Promise<CaregiverEducationHistory> {
  const response = await apiClient.get<{ data: CaregiverEducation[] }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments/caregiver-education`
  );
  return { educations: response.data };
}
