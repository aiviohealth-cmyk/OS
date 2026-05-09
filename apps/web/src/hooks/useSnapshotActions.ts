"use client";

import { useState, useCallback } from "react";
import { planningAPI } from "@/lib/api/planning";
import type {
  SnapshotPublishResponse,
  SnapshotCompareResult,
} from "@/lib/api/planning";

export function usePublishSnapshot() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publish = useCallback(
    async (snapshotId: string): Promise<SnapshotPublishResponse | null> => {
      setIsLoading(true);
      setError(null);
      try {
        return await planningAPI.publishSnapshot(snapshotId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fehler beim Freigeben");
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return { publish, isLoading, error };
}

export function useSnapshotCompare(
  draftId: string | null,
  publishedId: string | null,
) {
  const [data, setData] = useState<SnapshotCompareResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!draftId || !publishedId) return;
    setIsLoading(true);
    setError(null);
    try {
      setData(await planningAPI.compareSnapshots(draftId, publishedId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Fehler beim Laden des Vergleichs",
      );
    } finally {
      setIsLoading(false);
    }
  }, [draftId, publishedId]);

  return { data, isLoading, error, load };
}
