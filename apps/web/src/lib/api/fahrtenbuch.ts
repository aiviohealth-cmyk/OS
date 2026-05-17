import { apiClient } from "./client";

export interface LogbookEntry {
  id: string;
  vehicleId: string;
  vehicleName: string;
  userId: string;
  userName: string;
  reason: "tour" | "maintenance" | "private_use" | "other";
  status: "active" | "completed" | "cancelled";
  startedAt: string;
  endedAt: string | null;
  startMileage: number | null;
  endMileage: number | null;
  startLocation?: string;
  endLocation?: string;
  purpose?: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLogbookEntryDTO {
  vehicleId: string;
  userId: string;
  tourId?: string;
  reason: "tour" | "maintenance" | "private_use" | "other";
  startedAt: string;
  startMileage?: number;
  startLocation?: string;
  endLocation?: string;
  purpose?: string;
  notes?: string;
}

export interface UpdateLogbookEntryDTO {
  status?: "active" | "completed" | "cancelled";
  endedAt?: string;
  endMileage?: number;
  endLocation?: string;
  purpose?: string;
  notes?: string | null;
}

export interface LogbookFilters {
  vehicleId?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export const fahrtenbuchAPI = {
  /**
   * Get all logbook entries with filters
   * GET /api/v1/logbook
   */
  getLogbook: async (filters?: LogbookFilters) => {
    const params = new URLSearchParams();
    if (filters?.vehicleId) params.append("vehicleId", filters.vehicleId);
    if (filters?.userId) params.append("userId", filters.userId);
    if (filters?.startDate) params.append("startDate", filters.startDate);
    if (filters?.endDate) params.append("endDate", filters.endDate);
    if (filters?.status) params.append("status", filters.status);

    const query = params.toString();
    return apiClient.get<LogbookEntry[]>(`/api/v1/logbook${query ? `?${query}` : ""}`);
  },

  /**
   * Create new logbook entry
   * POST /api/v1/logbook
   */
  createLogbookEntry: async (data: CreateLogbookEntryDTO) => {
    return apiClient.post<LogbookEntry>("/api/v1/logbook", data);
  },

  /**
   * Update logbook entry
   * PATCH /api/v1/logbook/:id
   */
  updateLogbookEntry: async (id: string, data: UpdateLogbookEntryDTO) => {
    return apiClient.patch<LogbookEntry>(`/api/v1/logbook/${id}`, data);
  },

  /**
   * Delete logbook entry
   * DELETE /api/v1/logbook/:id
   */
  deleteLogbookEntry: async (id: string) => {
    return apiClient.delete(`/api/v1/logbook/${id}`);
  },

  /**
   * Get single logbook entry
   * GET /api/v1/logbook/:id
   */
  getLogbookEntry: async (id: string) => {
    return apiClient.get<LogbookEntry>(`/api/v1/logbook/${id}`);
  },
};
