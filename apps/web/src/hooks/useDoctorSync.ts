"use client";

import { apiClient } from "@/lib/api/client";
import { useCallback, useEffect, useState } from "react";

export interface SyncSummary {
  outOfSyncCount: number;
  totalWithLanr: number;
}

export interface SyncDiff {
  inSync: boolean;
  diff: Array<{
    field: string;
    tenantValue: string | null;
    directoryValue: string | null;
  }>;
}

export interface SyncStatus {
  syncSummary: SyncSummary | null;
  doctorDiff: Record<string, SyncDiff | null>;
  isLoading: boolean;
  isSyncing: boolean;
  fetchSyncSummary: () => Promise<void>;
  fetchSyncDiff: (doctorId: string) => Promise<SyncDiff | null>;
  applySync: (doctorId: string) => Promise<boolean>;
}

export function useDoctorSync(): SyncStatus {
  const [syncSummary, setSyncSummary] = useState<SyncSummary | null>(null);
  const [doctorDiff, setDoctorDiff] = useState<Record<string, SyncDiff | null>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchSyncSummary = useCallback(async () => {
    try {
      const data = await apiClient.get<SyncSummary>("/api/v1/doctors/sync-summary");
      setSyncSummary(data);
    } catch (error) {
      console.error("Failed to fetch sync summary:", error);
      setSyncSummary(null);
    }
  }, []);

  const fetchSyncDiff = useCallback(async (doctorId: string) => {
    try {
      const data = await apiClient.get<SyncDiff>(`/api/v1/doctors/${doctorId}/sync-diff`);
      setDoctorDiff((prev) => ({ ...prev, [doctorId]: data }));
      return data;
    } catch (error) {
      console.error("Failed to fetch sync diff:", error);
      setDoctorDiff((prev) => ({ ...prev, [doctorId]: null }));
      return null;
    }
  }, []);

  const applySync = useCallback(
    async (doctorId: string) => {
      try {
        setIsSyncing(true);
        await apiClient.post(`/api/v1/doctors/${doctorId}/sync`, {});
        await fetchSyncSummary();
        setDoctorDiff((prev) => ({ ...prev, [doctorId]: null }));
        return true;
      } catch (error) {
        console.error("Failed to apply sync:", error);
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [fetchSyncSummary]
  );

  useEffect(() => {
    setIsLoading(true);
    fetchSyncSummary().finally(() => setIsLoading(false));
  }, [fetchSyncSummary]);

  return {
    syncSummary,
    doctorDiff,
    isLoading,
    isSyncing,
    fetchSyncSummary,
    fetchSyncDiff,
    applySync,
  };
}
