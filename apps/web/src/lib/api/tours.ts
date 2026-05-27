import type { CheckEvent, Tour, Visit } from "../types";
import { apiClient } from "./client";

// Raw visit shape returned by /v1/visits — includes staffId not in the shared Visit type
export interface ApiVisit {
  id: string;
  tenantId: string;
  tourId: string | null;
  patientId: string;
  staffId: string | null;
  sortOrder: number;
  scheduledAt: string | null;
  durationMin: number | null;
  actualCheckinAt: string | null;
  actualCheckoutAt: string | null;
  status: "scheduled" | "in_progress" | "completed" | "missed" | "cancelled" | "unassigned";
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export const tourAPI = {
  /**
   * Get all tours with filters
   * GET /v1/tours?date={date}&nurseId={nurseId}&status={status}
   */
  getTours: async (filters?: {
    date?: Date;
    nurseId?: string;
    status?: Tour["status"];
  }) => {
    const params = new URLSearchParams();
    if (filters?.date) {
      params.append("date", filters.date.toISOString().split("T")[0]!);
    }
    if (filters?.nurseId) {
      params.append("nurseId", filters.nurseId);
    }
    if (filters?.status) {
      params.append("status", filters.status);
    }

    const query = params.toString();
    return apiClient.get<Tour[]>(`/v1/tours${query ? `?${query}` : ""}`);
  },

  /**
   * Get today's tour for current nurse
   * GET /v1/tours/today
   */
  getTodayTour: async () => {
    return apiClient.get<{
      tour: Tour;
      visits: Visit[];
    }>("/v1/tours/today");
  },

  /**
   * Get specific tour with visits
   * GET /v1/tours/{id}
   */
  getTour: async (tourId: string) => {
    return apiClient.get<{
      tour: Tour;
      visits: Visit[];
    }>(`/v1/tours/${tourId}`);
  },

  /**
   * Create new tour
   * POST /v1/tours
   */
  createTour: async (data: {
    nurseId: string;
    date: Date;
    status?: Tour["status"];
    notes?: string;
  }) => {
    return apiClient.post<Tour>("/v1/tours", {
      ...data,
      date: data.date.toISOString().split("T")[0]!,
    });
  },

  /**
   * Update tour
   * PUT /v1/tours/{id}
   */
  updateTour: async (tourId: string, data: Partial<Tour>) => {
    return apiClient.put<Tour>(`/v1/tours/${tourId}`, data);
  },

  /**
   * Delete tour (only if draft)
   * DELETE /v1/tours/{id}
   */
  deleteTour: async (tourId: string) => {
    return apiClient.delete(`/v1/tours/${tourId}`);
  },

  /**
   * Get visit details
   * GET /v1/visits/{id}
   */
  getVisit: async (visitId: string) => {
    return apiClient.get<Visit>(`/v1/visits/${visitId}`);
  },

  /**
   * Check in at a visit
   * POST /v1/visits/{id}/checkin
   */
  checkIn: async (
    visitId: string,
    data?: {
      clientTimestamp?: Date;
      gpsLat?: number;
      gpsLng?: number;
      deviceId?: string;
    }
  ) => {
    const payload = {
      ...data,
      clientTimestamp: data?.clientTimestamp?.toISOString() ?? new Date().toISOString(),
    };
    return apiClient.post<CheckEvent>(`/v1/visits/${visitId}/checkin`, payload);
  },

  /**
   * Check out from a visit
   * POST /v1/visits/{id}/checkout
   */
  checkOut: async (
    visitId: string,
    data?: {
      clientTimestamp?: Date;
      gpsLat?: number;
      gpsLng?: number;
      deviceId?: string;
    }
  ) => {
    const payload = {
      ...data,
      clientTimestamp: data?.clientTimestamp?.toISOString() ?? new Date().toISOString(),
    };
    return apiClient.post<CheckEvent>(`/v1/visits/${visitId}/checkout`, payload);
  },

  /**
   * Reorder visits within a tour
   * PUT /v1/tours/{id}/visits/order
   * visitOrder: array of visitIds in the desired sequence (position = array index)
   */
  reorderVisits: async (tourId: string, visitOrder: string[]) => {
    return apiClient.put<Visit[]>(`/v1/tours/${tourId}/visits/order`, {
      visitOrder,
    });
  },

  /**
   * Get all tours for today (GF Dashboard — all nurses)
   * GET /v1/tours?date={today}
   */
  getTodayTours: async () => {
    const today = new Date().toISOString().split("T")[0]!;
    return apiClient.get<Tour[]>(`/v1/tours?date=${today}`);
  },

  /**
   * Get all visits for a given date across all nurses
   * GET /v1/visits?date={date}
   */
  getAllVisitsByDate: async (date?: string) => {
    const d = date ?? new Date().toISOString().split("T")[0]!;
    return apiClient.get<ApiVisit[]>(`/v1/visits?date=${d}`);
  },

  /**
   * Subscribe to real-time tour updates (Server-Sent Events)
   * GET /v1/tours/live
   * Returns EventSource for streaming updates
   */
  subscribeLiveUpdates: (onEvent: (event: TourLiveEvent) => void) => {
    const eventSource = new EventSource("/v1/tours/live");

    eventSource.addEventListener("visit:checkin", (event) => {
      const data = JSON.parse(event.data);
      onEvent({ type: "visit:checkin", data });
    });

    eventSource.addEventListener("visit:checkout", (event) => {
      const data = JSON.parse(event.data);
      onEvent({ type: "visit:checkout", data });
    });

    eventSource.addEventListener("tour:status_changed", (event) => {
      const data = JSON.parse(event.data);
      onEvent({ type: "tour:status_changed", data });
    });

    eventSource.onerror = () => {
      console.error("SSE connection error");
      // Reconnect with backoff is handled by the caller (useGFDashboard)
    };

    return eventSource;
  },

  /**
   * Get previous day's vehicle for a staff member
   * GET /v1/tours/previous-vehicle/:staffId/:date
   */
  getPreviousVehicle: async (staffId: string, date: string) => {
    return apiClient.get<Vehicle>(`/v1/tours/previous-vehicle/${staffId}/${date}`);
  },

  /**
   * Get all vehicles
   * GET /v1/vehicles
   */
  getVehicles: async (filters?: { status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) {
      params.append("status", filters.status);
    }
    const query = params.toString();
    return apiClient.get<Vehicle[]>(`/v1/vehicles${query ? `?${query}` : ""}`);
  },

  /**
   * Create a new vehicle
   * POST /v1/vehicles
   */
  createVehicle: async (data: Omit<Vehicle, "id">) => {
    return apiClient.post<Vehicle>("/v1/vehicles", data);
  },

  /**
   * Update a vehicle
   * PATCH /v1/vehicles/:id
   */
  updateVehicle: async (vehicleId: string, data: Partial<Omit<Vehicle, "id">>) => {
    return apiClient.patch<Vehicle>(`/v1/vehicles/${vehicleId}`, data);
  },

  /**
   * Get vehicle logbook entries
   * GET /v1/vehicles/:id/logbook
   */
  getVehicleLogbook: async (vehicleId: string) => {
    return apiClient.get<VehicleLogbookEntry[]>(`/v1/vehicles/${vehicleId}/logbook`);
  },

  /**
   * Get vehicle tour history
   * GET /v1/vehicles/:id/tour-history
   */
  getVehicleTourHistory: async (vehicleId: string) => {
    return apiClient.get<VehicleTourHistoryEntry[]>(`/v1/vehicles/${vehicleId}/tour-history`);
  },

  /**
   * Create a logbook entry
   * POST /v1/vehicles/:id/logbook
   */
  createLogbookEntry: async (
    vehicleId: string,
    data: Omit<VehicleLogbookEntry, "id" | "vehicleId" | "createdAt" | "updatedAt">
  ) => {
    return apiClient.post<VehicleLogbookEntry>(`/v1/vehicles/${vehicleId}/logbook`, data);
  },

  /**
   * Update a logbook entry
   * PATCH /v1/vehicles/:id/logbook
   */
  updateLogbookEntry: async (
    vehicleId: string,
    data: { logbookId: string } & Partial<Omit<VehicleLogbookEntry, "id" | "vehicleId">>
  ) => {
    return apiClient.patch<VehicleLogbookEntry>(`/v1/vehicles/${vehicleId}/logbook`, data);
  },

  /**
   * Delete a logbook entry
   * DELETE /v1/vehicles/:id/logbook/:logbookId
   */
  deleteLogbookEntry: async (vehicleId: string, logbookId: string) => {
    return apiClient.delete(`/v1/vehicles/${vehicleId}/logbook/${logbookId}`);
  },

  /**
   * Get vehicle driver assignments
   * GET /v1/vehicles/:id/drivers
   */
  getVehicleDrivers: async (vehicleId: string) => {
    return apiClient.get<VehicleDriverAssignment[]>(`/v1/vehicles/${vehicleId}/drivers`);
  },

  /**
   * Create a driver assignment
   * POST /v1/vehicles/:id/drivers
   */
  createDriverAssignment: async (
    vehicleId: string,
    data: Omit<VehicleDriverAssignment, "id" | "vehicleId" | "createdAt" | "updatedAt">
  ) => {
    return apiClient.post<VehicleDriverAssignment>(`/v1/vehicles/${vehicleId}/drivers`, data);
  },

  /**
   * Update a driver assignment
   * PATCH /v1/vehicles/:id/drivers/:assignmentId
   */
  updateDriverAssignment: async (
    vehicleId: string,
    assignmentId: string,
    data: Partial<Omit<VehicleDriverAssignment, "id" | "vehicleId">>
  ) => {
    return apiClient.patch<VehicleDriverAssignment>(
      `/v1/vehicles/${vehicleId}/drivers/${assignmentId}`,
      data
    );
  },

  /**
   * Delete a driver assignment
   * DELETE /v1/vehicles/:id/drivers/:assignmentId
   */
  deleteDriverAssignment: async (vehicleId: string, assignmentId: string) => {
    return apiClient.delete(`/v1/vehicles/${vehicleId}/drivers/${assignmentId}`);
  },
};

export type TourLiveEvent = {
  type:
    | "visit:checkin"
    | "visit:checkout"
    | "visit:assigned"
    | "visit:unassigned"
    | "tour:status_changed"
    | "tour:reordered"
    | "connected"
    | "heartbeat";
  data: Record<string, unknown>;
};

export interface Vehicle {
  id: string;
  name: string;
  licensePlate: string | null;
  type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
  status: "active" | "inactive" | "in_maintenance";
  capacityPersons: number;
  notes: string | null;
}

export interface VehicleLogbookEntry {
  id: string;
  vehicleId: string;
  userId: string;
  reason: "tour" | "maintenance" | "private_use" | "other";
  status: "active" | "completed" | "cancelled";
  startedAt: string;
  endedAt: string | null;
  startMileage: number | null;
  endMileage: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleDriverAssignment {
  id: string;
  vehicleId: string;
  userId: string;
  status: "active" | "inactive";
  validFrom: string;
  validTo: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleTourHistoryEntry {
  tourId: string;
  tourName: string;
  date: string;
  driverName: string;
  driverId: string;
  startMileage: number;
  endMileage: number;
  km: number;
}
