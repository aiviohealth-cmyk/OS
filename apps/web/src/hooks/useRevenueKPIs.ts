import { useState, useEffect } from "react";
import { reportingV2Client } from "@/lib/api/reporting";
import type {
  RevenueKPIResponse,
  MDKResponse,
  QPRResponse,
} from "@/lib/api/reporting";

interface UseRevenueKPIsResult {
  data: RevenueKPIResponse | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export function useRevenueKPIs(
  period: "month" | "year" = "month",
): UseRevenueKPIsResult {
  const [data, setData] = useState<RevenueKPIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [tick, setTick] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick is a manual refetch trigger
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setIsError(false);
    reportingV2Client
      .getRevenueKPIs(period)
      .then((result) => {
        if (!cancelled) {
          setData(result);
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

  return { data, isLoading, isError, refetch: () => setTick((t) => t + 1) };
}

interface UseMDKResult {
  data: MDKResponse | null;
  isLoading: boolean;
}

export function useMDK(): UseMDKResult {
  const [data, setData] = useState<MDKResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    reportingV2Client
      .getMDK()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, isLoading };
}

interface UseQPRResult {
  data: QPRResponse | null;
  isLoading: boolean;
}

export function useQPR(): UseQPRResult {
  const [data, setData] = useState<QPRResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    reportingV2Client
      .getQPR()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, isLoading };
}
