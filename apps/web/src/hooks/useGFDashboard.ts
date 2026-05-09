import { useCallback, useEffect, useRef, useState } from "react";
import { tourAPI, type ApiVisit, type TourLiveEvent } from "@/lib/api/tours";
import type { Tour } from "@/lib/types";

export interface GFVisitBlock {
  id: string;
  patientId: string;
  staffId: string;
  startTime: string;
  durationMin: number;
  status: "pending" | "active" | "completed" | "late";
  tourId: string | null;
}

export interface GFAlertItem {
  id: string;
  type: "late" | "unstarted" | "synced";
  message: string;
  staffId: string;
  timestamp: Date;
}

interface UseGFDashboardReturn {
  visits: GFVisitBlock[];
  alerts: GFAlertItem[];
  tours: Tour[];
  isLoading: boolean;
  isError: boolean;
  sseConnected: boolean;
  refetch: () => Promise<void>;
}

function toVisitStatus(
  raw: ApiVisit["status"],
  scheduledAt: string | null,
): GFVisitBlock["status"] {
  if (raw === "completed") return "completed";
  if (raw === "in_progress") return "active";

  // Detect "late": scheduled in the past but still pending
  if (raw === "scheduled" && scheduledAt) {
    const planned = new Date(scheduledAt);
    const now = new Date();
    if (now.getTime() - planned.getTime() > 15 * 60 * 1000) return "late";
  }

  return "pending";
}

function formatTime(scheduledAt: string | null): string {
  if (!scheduledAt) return "--:--";
  const d = new Date(scheduledAt);
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

function deriveAlerts(visits: GFVisitBlock[]): GFAlertItem[] {
  const now = new Date();
  return visits
    .filter((v) => v.status === "late")
    .map((v) => ({
      id: `alert-late-${v.id}`,
      type: "late" as const,
      message: `Besuch verspätet — ${v.startTime}`,
      staffId: v.staffId,
      timestamp: now,
    }));
}

export function useGFDashboard(): UseGFDashboardReturn {
  const [visits, setVisits] = useState<GFVisitBlock[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [alerts, setAlerts] = useState<GFAlertItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setIsError(false);

      const [rawVisits, rawTours] = await Promise.all([
        tourAPI.getAllVisitsByDate(),
        tourAPI.getTodayTours(),
      ]);

      const mapped: GFVisitBlock[] = rawVisits.map((v) => ({
        id: v.id,
        patientId: v.patientId,
        staffId: v.staffId ?? v.tourId ?? "unknown",
        startTime: formatTime(v.scheduledAt),
        durationMin: v.durationMin ?? 0,
        status: toVisitStatus(v.status, v.scheduledAt),
        tourId: v.tourId,
      }));

      setVisits(mapped);
      setTours(rawTours);
      setAlerts(deriveAlerts(mapped));
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // SSE subscription to /v1/tours/live — with exponential backoff reconnect
  useEffect(() => {
    let cancelled = false;
    let reconnectDelay = 1_000;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function setupSSE() {
      if (cancelled) return;

      const es = tourAPI.subscribeLiveUpdates((event: TourLiveEvent) => {
        if (event.type === "connected") {
          setSseConnected(true);
          return;
        }

        if (event.type === "visit:checkin") {
          const { visitId } = event.data as { visitId: string };
          setVisits((prev) =>
            prev.map((v) =>
              v.id === visitId ? { ...v, status: "active" as const } : v,
            ),
          );
        } else if (event.type === "visit:checkout") {
          const { visitId } = event.data as { visitId: string };
          setVisits((prev) =>
            prev.map((v) =>
              v.id === visitId ? { ...v, status: "completed" as const } : v,
            ),
          );
        } else if (
          event.type === "tour:status_changed" ||
          event.type === "visit:assigned" ||
          event.type === "visit:unassigned"
        ) {
          // Re-fetch on structural changes
          void fetchData();
        }
      });

      eventSourceRef.current = es;

      es.addEventListener("open", () => {
        setSseConnected(true);
        reconnectDelay = 1_000; // reset on successful connection
      });

      es.addEventListener("error", () => {
        setSseConnected(false);
        es.close();
        if (!cancelled) {
          reconnectTimer = setTimeout(() => {
            reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
            setupSSE();
          }, reconnectDelay);
        }
      });
    }

    setupSSE();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      eventSourceRef.current?.close();
      setSseConnected(false);
    };
  }, [fetchData]);

  // Recompute alerts whenever visits change
  useEffect(() => {
    setAlerts(deriveAlerts(visits));
  }, [visits]);

  // Initial fetch + 60s polling (SSE handles real-time; poll as fallback)
  useEffect(() => {
    void fetchData();
    const id = setInterval(() => void fetchData(), 60_000);
    return () => clearInterval(id);
  }, [fetchData]);

  return {
    visits,
    alerts,
    tours,
    isLoading,
    isError,
    sseConnected,
    refetch: fetchData,
  };
}
