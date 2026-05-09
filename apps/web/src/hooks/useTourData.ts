import { useEffect, useState, useCallback } from "react";
import { tourAPI, type TourLiveEvent } from "@/lib/api/tours";
import type { Tour, Visit, CheckEvent } from "@/lib/types";

interface UseTourDataOptions {
  autoRefresh?: boolean;
  refetchInterval?: number;
  subscribeLive?: boolean;
}

interface UseTourDataReturn {
  tour: Tour | null;
  visits: Visit[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  checkIn: (visitId: string) => Promise<void>;
  checkOut: (visitId: string) => Promise<void>;
  refetch: () => Promise<void>;
  isOnline: boolean;
  isSyncing: boolean;
}

export const useTourData = (options: UseTourDataOptions = {}): UseTourDataReturn => {
  const { autoRefresh = true, refetchInterval = 30000, subscribeLive = false } = options;

  const [tour, setTour] = useState<Tour | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isOnline, setIsOnline] = useState(typeof window !== "undefined" ? navigator.onLine : true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    if (typeof window !== "undefined") {
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  // Fetch tour data
  const fetchTourData = useCallback(async () => {
    try {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      const { tour: fetchedTour, visits: fetchedVisits } = await tourAPI.getTodayTour();
      setTour(fetchedTour);
      setVisits(fetchedVisits);
    } catch (err) {
      setIsError(true);
      setError(err instanceof Error ? err : new Error("Failed to fetch tour data"));
      console.error("Error fetching tour data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check in
  const handleCheckIn = useCallback(async (visitId: string) => {
    try {
      setIsSyncing(true);
      const checkEvent = await tourAPI.checkIn(visitId, {
        clientTimestamp: new Date(),
      });

      setVisits((prev) =>
        prev.map((v) =>
          v.id === visitId ? { ...v, status: "active", actualStart: new Date().toISOString() } : v
        )
      );
    } catch (err) {
      console.error("Check-in failed:", err);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Check out
  const handleCheckOut = useCallback(async (visitId: string) => {
    try {
      setIsSyncing(true);
      const checkEvent = await tourAPI.checkOut(visitId, {
        clientTimestamp: new Date(),
      });

      setVisits((prev) =>
        prev.map((v) =>
          v.id === visitId ? { ...v, status: "completed", actualEnd: new Date().toISOString() } : v
        )
      );
    } catch (err) {
      console.error("Check-out failed:", err);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Subscribe to live updates
  useEffect(() => {
    if (!subscribeLive) return;

    try {
      const eventSource = tourAPI.subscribeLiveUpdates((event: TourLiveEvent) => {
        if (event.type === "visit:checkin") {
          const { visitId } = event.data as { visitId: string };
          setVisits((prev) =>
            prev.map((v) =>
              v.id === visitId
<<<<<<< HEAD
                ? { ...v, status: "active", actualStart: new Date().toISOString() }
=======
                ? {
                    ...v,
                    status: "active",
                    actualStart: new Date().toISOString(),
                  }
>>>>>>> develop
                : v
            )
          );
        } else if (event.type === "visit:checkout") {
          const { visitId } = event.data as { visitId: string };
          setVisits((prev) =>
            prev.map((v) =>
              v.id === visitId
<<<<<<< HEAD
                ? { ...v, status: "completed", actualEnd: new Date().toISOString() }
=======
                ? {
                    ...v,
                    status: "completed",
                    actualEnd: new Date().toISOString(),
                  }
>>>>>>> develop
                : v
            )
          );
        }
      });

      return () => {
        eventSource.close();
      };
    } catch (err) {
      console.error("Failed to subscribe to live updates:", err);
    }
  }, [subscribeLive]);

  // Auto-refresh
  useEffect(() => {
    fetchTourData();

    if (!autoRefresh) return;

    const interval = setInterval(fetchTourData, refetchInterval);
    return () => clearInterval(interval);
  }, [fetchTourData, autoRefresh, refetchInterval]);

  return {
    tour,
    visits,
    isLoading,
    isError,
    error,
    checkIn: handleCheckIn,
    checkOut: handleCheckOut,
    refetch: fetchTourData,
    isOnline,
    isSyncing,
  };
};
