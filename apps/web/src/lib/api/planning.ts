import { apiClient } from "./client";

export interface UnplannedVisit {
  id: string;
  patientId: string;
  patientName: string;
  patientAddress: string;
  scheduledAt: string;
  durationMin: number;
  services: string[];
  requiredQualifications: string[];
}

export interface QualificationStatus {
  status: "ok" | "warning" | "blocked";
  reasons: string[];
}

export interface PlanningVisit {
  id: string;
  patientId: string;
  patientName: string;
  patientAddress: string;
  scheduledAt: string;
  durationMin: number;
  services: string[];
  position: number;
  travelTimeMin: number;
  qualificationStatus: QualificationStatus;
}

export interface TourMetricsData {
  totalDurationMin: number;
  contactTimeMin: number;
  travelTimeMin: number;
  wirtschaftlichkeitPercent: number;
}

export interface TourDiff {
  tourId: string;
  changes: Array<{
    field: string;
    oldValue: any;
    newValue: any;
    timestamp: string;
  }>;
  summary: string;
}

export interface VisitDiff {
  visitId: string;
  changes: Array<{
    field: string;
    oldValue: any;
    newValue: any;
    timestamp: string;
  }>;
  summary: string;
}

export interface SnapshotCompareResult {
  tourDiffs: TourDiff[];
  visitDiffs: VisitDiff[];
  summary: {
    totalToursChanged: number;
    totalVisitsChanged: number;
    timestamp: string;
  };
}

export interface PlanningTour {
  id: string;
  nurseId: string;
  nurseName: string;
  date: string;
  startTime: string;
  status: "draft" | "scheduled" | "in_progress" | "completed";
  visits: PlanningVisit[];
  metrics: TourMetricsData;
}

export interface AssignVisitResponse {
  visit: PlanningVisit;
  qualificationStatus: QualificationStatus;
}

export interface CreateTourPayload {
  nurseId: string;
  nurseName: string;
  date: string;
  startTime: string;
  notes?: string;
}

export const planningAPI = {
  getUnplannedVisits: (date: string) =>
    apiClient.get<UnplannedVisit[]>(`/v1/visits?date=${date}&status=unassigned`),

  getTours: (date: string) => apiClient.get<PlanningTour[]>(`/v1/tours?date=${date}&view=planning`),

  assignVisit: (visitId: string, tourId: string) =>
    apiClient.patch<AssignVisitResponse>(`/v1/visits/${visitId}`, { tourId }),

  unassignVisit: (visitId: string) =>
    apiClient.patch<AssignVisitResponse>(`/v1/visits/${visitId}`, {
      tourId: null,
    }),

  reorderVisits: (tourId: string, visitIds: string[]) =>
    apiClient.put<{ ok: boolean }>(`/v1/tours/${tourId}/visits/reorder`, {
      visitIds,
    }),

  createTour: (payload: CreateTourPayload) => apiClient.post<PlanningTour>("/v1/tours", payload),

  compareSnapshots: (baseId: string, compareId: string) =>
    apiClient.get<SnapshotCompareResult>(
      `/v1/tours/snapshots/compare?baseId=${baseId}&compareId=${compareId}`
    ),
};
