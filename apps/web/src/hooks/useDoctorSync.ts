"use client";

import { apiClient } from "@/lib/api/client";
import { useCallback, useState } from "react";

export interface SyncSummary {
  outOfSyncCount: number;
  totalWithLanr: number;
}

export interface SyncDiff {
  inSync: boolean;
  diff: {
    field: string;
    tenantValue: string | null;
    directoryValue: string | null;
  }[];
}

export interface SyncStatus {
  syncSummary: SyncSummary | null;
  isLoading: boolean;
  isSyncing: boolean;
  error: Error | null;
  fetchSyncSummary: () => Promise<void>;
  fetchSyncDiff: (doctorId: string) => Promise<SyncDiff | null>;
  applySync: (doctorId: string) => Promise<boolean>;
}

export function useDoctorSync() {
  const [syncSummary, setSyncSummary] = useState<SyncSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSyncSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiClient.get<{ data?: SyncSummary }>("/api/v1/doctors/sync-summary");
      setSyncSummary(result.data || null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch sync summary"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchSyncDiff = useCallback(async (doctorId: string): Promise<SyncDiff | null> => {
    try {
      const result = await apiClient.get<{ data?: SyncDiff }>(
        `/api/v1/doctors/${doctorId}/sync-diff`
      );
      return result.data || null;
    } catch {
      return null;
    }
  }, []);

  const applySync = useCallback(async (doctorId: string): Promise<boolean> => {
    setIsSyncing(true);
    setError(null);
    try {
      await apiClient.post(`/api/v1/doctors/${doctorId}/sync`, {});
      return true;
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to sync doctor"));
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  return {
    syncSummary,
    isLoading,
    isSyncing,
    error,
    fetchSyncSummary,
    fetchSyncDiff,
    applySync,
  };
}
