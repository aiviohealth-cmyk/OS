import { apiClient } from "./client";

export interface GenerateResult {
  generated: number;
  skipped: number;
  conflicts: number;
  shifts: unknown[];
}

export type ShiftType = "morning" | "afternoon" | "evening" | "night" | "on_call" | "custom";

export interface Shift {
  id: string;
  staffId: string;
  shiftDate: string;
  shiftType: ShiftType;
  startTime: string;
  endTime: string;
  status: string;
}

export interface MonthlyShiftsResponse {
  year: number;
  month: number;
  shifts: Shift[];
  staffIds: string[];
}

export interface DaySummary {
  date: string;
  required: number;
  assigned: number;
  status: "grün" | "gelb" | "rot";
}

export interface SollIstEntry {
  staffId: string;
  staffName: string;
  sollHours: number;
  istHours: number;
  deltaHours: number;
  vacationDays?: number;
  sickDays?: number;
}

export interface SollIstResponse {
  year: number;
  month: number;
  entries: SollIstEntry[];
}

export interface SubstitutionCandidate {
  staffId: string;
  staffName: string;
  hasShift: boolean;
  hasConflict: boolean;
  conflictReason: string | null;
  qualificationMatch: boolean;
  available?: boolean;
  conflict?: string;
}

export interface SickReportResult {
  shiftId: string;
  staffId: string;
  date: string;
  substitutionNeeded: boolean;
}

export interface SelfServiceSettings {
  selfServiceEnabled: boolean;
  availabilityFeatureEnabled: boolean;
}

export interface SubstitutionCandidate {
  staffId: string;
  staffName: string;
  available: boolean;
  conflict?: string;
}

export interface ShiftSwapRequest {
  sourceStaffId: string;
  sourceDate: string;
  targetStaffId: string;
  targetDate: string;
}

export interface AvailabilityEntry {
  id: string;
  staffId: string;
  availabilityDate: string;
  availabilityType:
    | "available"
    | "unavailable"
    | "vacation"
    | "sick"
    | "training"
    | "requested_off";
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface CreateAvailabilityPayload {
  availabilityDate: string;
  availabilityType: AvailabilityEntry["availabilityType"];
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface PrivateAppointment {
  id: string;
  staffId: string;
  appointmentDate: string;
  startTime?: string;
  endTime?: string;
  allDay: boolean;
  title?: string;
  note?: string;
}

export interface CreatePrivateAppointmentPayload {
  appointmentDate: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  title?: string;
  note?: string;
}

export interface EmployeeDocument {
  id: string;
  staffId: string;
  docType: "arbeitsvertrag" | "lohnabrechnung" | "bescheinigung" | "other";
  fileName: string;
  year?: number;
  month?: number;
  createdAt: string;
}

export const dienstplanungApi = {
  generate: (year: number, month: number) =>
    apiClient.post<GenerateResult>("/api/v1/shifts/generate", { year, month }),

  getMonthlyShifts: (year: number, month: number) =>
    apiClient.get<MonthlyShiftsResponse>(`/api/v1/shifts/monthly/${year}/${month}`),

  getStaffShifts: (staffId: string, year: number, month: number) =>
    apiClient.get<Shift[]>(`/api/v1/shifts/staff/${staffId}?year=${year}&month=${month}`),

  getSollIst: (year: number, month: number) =>
    apiClient.get<SollIstResponse>(`/api/v1/shifts/soll-ist/${year}/${month}`),

  getDaySummaries: (year: number, month: number) =>
    apiClient.get<{ year: number; month: number; summaries: DaySummary[] }>(
      `/api/v1/shifts/day-summaries/${year}/${month}`
    ),

  reportSick: (shiftId: string, substituteStaffId?: string) =>
    apiClient.post<SickReportResult>(`/api/v1/shifts/${shiftId}/sick-report`, {
      substituteStaffId,
    }),

  getSubstitutionCandidates: (shiftId: string) =>
    apiClient
      .get<{ candidates: SubstitutionCandidate[] }>(
        `/api/v1/shifts/substitution-candidates?shiftId=${shiftId}`
      )
      .then((r) => r.candidates),

  verifyPin: (staffId: string, pin: string) =>
    apiClient.post<{ verified: boolean }>("/api/v1/self-service/verify-pin", { staffId, pin }),

  setPin: (staffId: string, pin: string) =>
    apiClient.post<{ success: boolean }>("/api/v1/self-service/set-pin", { staffId, pin }),

  getSettings: () => apiClient.get<SelfServiceSettings>("/api/v1/self-service/settings"),

  updateSettings: (settings: Partial<SelfServiceSettings>) =>
    apiClient.patch<SelfServiceSettings>("/api/v1/self-service/settings", settings),

  getAvailability: (staffId: string, dateFrom: string, dateTo: string) =>
    apiClient.get<AvailabilityEntry[]>(
      `/api/v1/self-service/${staffId}/availability?dateFrom=${dateFrom}&dateTo=${dateTo}`
    ),

  createAvailability: (staffId: string, payload: CreateAvailabilityPayload) =>
    apiClient.post<AvailabilityEntry>(`/api/v1/self-service/${staffId}/availability`, payload),

  deleteAvailability: (staffId: string, id: string) =>
    apiClient.delete<void>(`/api/v1/self-service/${staffId}/availability/${id}`),

  getPrivateAppointments: (staffId: string, dateFrom: string, dateTo: string) =>
    apiClient.get<PrivateAppointment[]>(
      `/api/v1/self-service/${staffId}/private-appointments?dateFrom=${dateFrom}&dateTo=${dateTo}`
    ),

  createPrivateAppointment: (staffId: string, payload: CreatePrivateAppointmentPayload) =>
    apiClient.post<PrivateAppointment>(
      `/api/v1/self-service/${staffId}/private-appointments`,
      payload
    ),

  deletePrivateAppointment: (staffId: string, id: string) =>
    apiClient.delete<void>(`/api/v1/self-service/${staffId}/private-appointments/${id}`),

  getEmployeeDocuments: (staffId: string, docType?: string) => {
    const params = new URLSearchParams({ staffId });
    if (docType) params.set("docType", docType);
    return apiClient.get<EmployeeDocument[]>(`/api/v1/employee-documents?${params}`);
  },

  downloadDocument: (id: string, staffId: string) =>
    apiClient.get<{ url: string; expiresIn: number }>(
      `/api/v1/employee-documents/${id}/download-self/${staffId}`
    ),

  deleteDocument: (id: string) => apiClient.delete<void>(`/api/v1/employee-documents/${id}`),

  // Sprint 2: Krankmeldung & Substitution
  reportSick: (shiftId: string, substituteStaffId?: string) =>
    apiClient.post<void>(`/api/v1/shifts/${shiftId}/sick-report`, { substituteStaffId }),

  getSubstitutionCandidates: (shiftId: string) =>
    apiClient.get<SubstitutionCandidate[]>(
      `/api/v1/shifts/substitution-candidates?shiftId=${shiftId}`
    ),

  swapShifts: (request: ShiftSwapRequest) => apiClient.post<void>("/api/v1/shifts/swap", request),

  uploadDocument: (
    staffId: string,
    docType: string,
    fileName: string,
    file: File,
    year?: number,
    month?: number
  ) => {
    const params = new URLSearchParams({ staffId, docType, fileName });
    if (year) params.set("year", String(year));
    if (month) params.set("month", String(month));
    return fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/v1/employee-documents/upload?${params}`,
      {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/pdf",
          Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("auth-token") : ""}`,
        },
        body: file,
      }
    ).then((r) => {
      if (!r.ok) throw new Error(`Upload failed: ${r.status}`);
      return r.json() as Promise<EmployeeDocument>;
    });
  },
};
