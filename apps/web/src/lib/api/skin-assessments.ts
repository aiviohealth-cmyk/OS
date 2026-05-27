import { apiClient } from "./client";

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

export interface CaregiverEducationHistory {
  educations: CaregiverEducation[];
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

export async function getCaregiverEducations(patientId: string) {
  const response = await apiClient.get<{ data: CaregiverEducation[] }>(
    `/api/v1/stammdaten/patients/${patientId}/skin-assessments/caregiver-education`
  );
  return response.data;
}
