import { apiClient } from "./client";
import type { PlanSnapshot } from "@/lib/types/planning";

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

export type VisitDiffStatus = "added" | "removed" | "moved" | "unchanged";

export interface VisitDiff {
  id: string;
  diffStatus: VisitDiffStatus;
  scheduledAt: string;
  patientName: string;
  patientAddress: string;
}

export interface TourDiff {
  tourId: string;
  nurseName: string;
  visits: VisitDiff[];
}

export interface SnapshotCompareResult {
  draft: { tours: TourDiff[] };
  published: { tours: TourDiff[] };
  summary: {
    added: number;
    removed: number;
    moved: number;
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

export interface SnapshotPublishResponse {
  newDraftSnapshot: { id: string };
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

  publishSnapshot: (snapshotId: string) =>
    apiClient.post<SnapshotPublishResponse>(`/v1/tours/snapshots/${snapshotId}/publish`, {}),

  getSnapshots: (date: string) =>
    apiClient.get<PlanSnapshot[]>(`/v1/tours/snapshots?date=${date}`),
};
