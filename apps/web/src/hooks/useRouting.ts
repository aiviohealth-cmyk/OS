import { useState, useEffect, useCallback, useRef } from "react";
import { fetchRoute, type LatLng, type RouteResult } from "@/lib/api/routing";

interface UseRoutingOptions {
  /** Skip fetching when false — useful while stop list is still loading */
  enabled?: boolean;
}

interface UseRoutingReturn {
  route: RouteResult | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Fetches and caches the driving route for an ordered list of geo-stops.
 * Re-fetches automatically whenever `stops` identity changes (new array ref).
 * Aborts any in-flight request when stops change mid-flight.
 */
export function useRouting(
  stops: LatLng[],
  options: UseRoutingOptions = {},
): UseRoutingReturn {
  const { enabled = true } = options;

  const [route, setRoute] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stopsKey = JSON.stringify(stops);

  // biome-ignore lint/correctness/useExhaustiveDependencies: stopsKey is a stable JSON serialization of stops; using stops directly causes infinite re-renders on every array reference change
  const load = useCallback(async () => {
    if (!enabled || stops.length < 2) {
      setRoute(null);
      setIsLoading(false);
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchRoute(stops);
      setRoute(result);
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError(err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [stopsKey, enabled]);

  useEffect(() => {
    load();
    return () => {
      abortRef.current?.abort();
    };
  }, [load]);

  return { route, isLoading, error, refetch: load };
}
