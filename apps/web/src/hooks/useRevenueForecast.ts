import { useState, useEffect } from "react";
import { reportingClient } from "@/lib/api/reporting";
import type { RevenueForecast } from "@/lib/api/reporting";

interface UseForecastResult {
  data: RevenueForecast | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export function useRevenueForecast(period: string): UseForecastResult {
  const [data, setData] = useState<RevenueForecast | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [tick, setTick] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick is an intentional refetch counter — not used in effect body but triggers re-fetch on demand
  useEffect(() => {
    if (!period) return;

    let cancelled = false;
    setIsLoading(true);
    setIsError(false);

    reportingClient
      .getRevenueForecast(period)
      .then((result) => {
        if (!cancelled) {
          setData(result.data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsError(true);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [period, tick]);

  return {
    data,
    isLoading,
    isError,
    refetch: () => setTick((t) => t + 1),
  };
}
