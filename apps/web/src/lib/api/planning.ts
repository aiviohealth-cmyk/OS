import { apiClient } from "./client";
<<<<<<< HEAD
import type { PlanSnapshot } from "@/lib/types/planning";

export type { PlanSnapshot };
=======
>>>>>>> develop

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
<<<<<<< HEAD
  requiredQualifications: string[];
  position: number;
  travelTimeMin: number;
  qualificationStatus: QualificationStatus;
  gpsLat?: number | null;
  gpsLng?: number | null;
=======
  position: number;
  travelTimeMin: number;
  qualificationStatus: QualificationStatus;
>>>>>>> develop
}

export interface TourMetricsData {
  totalDurationMin: number;
  contactTimeMin: number;
  travelTimeMin: number;
  wirtschaftlichkeitPercent: number;
}

export interface PlanningTour {
  id: string;
  nurseId: string;
  nurseName: string;
  date: string;
  startTime: string;
  status: "draft" | "scheduled" | "in_progress" | "completed";
<<<<<<< HEAD
  shiftSyncStatus?: "ok" | "conflict";
=======
>>>>>>> develop
  visits: PlanningVisit[];
  metrics: TourMetricsData;
}

export interface AssignVisitResponse {
  visit: PlanningVisit;
  qualificationStatus: QualificationStatus;
}

<<<<<<< HEAD
export interface TourRecommendationReason {
  icon: string;
  text: string;
}

export interface TourRecommendation {
  tourId: string;
  recommended: boolean;
  score: number;
  reasons: TourRecommendationReason[];
}

=======
>>>>>>> develop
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
<<<<<<< HEAD
    apiClient.patch<AssignVisitResponse>(`/v1/visits/${visitId}`, { tourId: null }),

  reorderVisits: (tourId: string, visitIds: string[]) =>
    apiClient.put<{ ok: boolean }>(`/v1/tours/${tourId}/visits/reorder`, { visitIds }),

  createTour: (payload: CreateTourPayload) => apiClient.post<PlanningTour>("/v1/tours", payload),

  getSnapshots: (date: string) =>
    apiClient.get<PlanSnapshot[]>(`/v1/planning/snapshots?date=${date}`),

  getSnapshot: (id: string) =>
    apiClient.get<PlanSnapshot & { tours: PlanningTour[] }>(`/v1/planning/snapshots/${id}`),

  getTourRecommendations: (visitId: string) =>
    apiClient.get<TourRecommendation[]>(`/v1/visits/${visitId}/tour-recommendations`),

  publishSnapshot: (id: string) =>
    apiClient.post<SnapshotPublishResponse>(`/v1/planning/snapshots/${id}/publish`, {}),

  compareSnapshots: (draftId: string, publishedId: string) =>
    apiClient.get<SnapshotCompareResult>(
      `/v1/planning/snapshots/compare?a=${draftId}&b=${publishedId}`
    ),
};

export interface SnapshotPublishResponse {
  publishedSnapshot: PlanSnapshot;
  newDraftSnapshot: PlanSnapshot;
}

export interface VisitDiff {
  id: string;
  patientId: string;
  patientName: string;
  patientAddress: string;
  scheduledAt: string;
  durationMin: number;
  services: string[];
  diffStatus: "added" | "removed" | "moved" | "unchanged";
  movedFromTourId?: string;
  movedToTourId?: string;
}

export interface TourDiff {
  tourId: string;
  nurseId: string;
  nurseName: string;
  visits: VisitDiff[];
}

export interface SnapshotCompareSide {
  snapshotId: string;
  versionNumber: number;
  tours: TourDiff[];
}

export interface SnapshotCompareResult {
  draft: SnapshotCompareSide;
  published: SnapshotCompareSide;
  summary: {
    added: number;
    removed: number;
    moved: number;
  };
}
=======
    apiClient.patch<AssignVisitResponse>(`/v1/visits/${visitId}`, {
      tourId: null,
    }),

  reorderVisits: (tourId: string, visitIds: string[]) =>
    apiClient.put<{ ok: boolean }>(`/v1/tours/${tourId}/visits/reorder`, {
      visitIds,
    }),

  createTour: (payload: CreateTourPayload) => apiClient.post<PlanningTour>("/v1/tours", payload),
};
>>>>>>> develop
