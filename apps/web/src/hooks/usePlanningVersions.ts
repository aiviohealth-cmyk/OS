"use client";

import { useState, useEffect, useCallback } from "react";
import { planningAPI } from "@/lib/api/planning";
import type { PlanSnapshot } from "@/lib/types/planning";

export function usePlanningVersions(date: string) {
  const [snapshots, setSnapshots] = useState<PlanSnapshot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSnapshots = useCallback((dateStr: string) => {
    setIsLoading(true);
    return planningAPI
      .getSnapshots(dateStr)
      .then((snaps) => {
        setSnapshots(snaps);
        const latestDraft = [...snaps]
          .reverse()
          .find((s) => s.status === "draft");
        setSelectedId(
          (prev) =>
            prev ?? latestDraft?.id ?? snaps[snaps.length - 1]?.id ?? null,
        );
      })
      .catch(() => setSnapshots([]))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setSelectedId(null);
    fetchSnapshots(date);
  }, [date, fetchSnapshots]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    return planningAPI
      .getSnapshots(date)
      .then((snaps) => {
        setSnapshots(snaps);
        const latestDraft = [...snaps]
          .reverse()
          .find((s) => s.status === "draft");
        setSelectedId(latestDraft?.id ?? snaps[snaps.length - 1]?.id ?? null);
      })
      .catch(() => setSnapshots([]))
      .finally(() => setIsLoading(false));
  }, [date]);

  const selectedSnapshot = snapshots.find((s) => s.id === selectedId) ?? null;

  return {
    snapshots,
    selectedId,
    setSelectedId,
    selectedSnapshot,
    isLoading,
    refresh,
  };
}
