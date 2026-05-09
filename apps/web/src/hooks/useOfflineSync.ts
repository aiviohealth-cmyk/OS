/**
 * Hook for managing offline sync state and operations.
 * Provides UI with real-time sync status, queue management, and error handling.
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { getPendingEntries, deleteOfflineEntry } from "@/lib/offline/db";
import { watchOnlineStatus, isOnline } from "@/lib/offline/service-worker";
import { apiClient } from "@/lib/api/client";
import type { SyncState } from "@/lib/types";

export type SyncErrorType = "network" | "conflict" | "validation" | "server" | "unknown";

interface SyncError {
  type: SyncErrorType;
  message: string;
  itemCount: number;
}

export interface OfflineSyncState extends SyncState {
  error: SyncError | null;
}

export function useOfflineSync() {
  const [state, setState] = useState<OfflineSyncState>({
    isOnline: typeof window !== "undefined" ? isOnline() : false,
    queuedItems: 0,
    isSyncing: false,
    error: null,
  });

  const updateQueueCount = useCallback(async () => {
    const queue = await getPendingEntries();
    setState((prev) => ({ ...prev, queuedItems: queue.length }));
  }, []);

  const classifyError = useCallback((error: unknown): SyncError => {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();

      if (message.includes("network") || message.includes("offline")) {
        return {
          type: "network",
          message: error.message,
          itemCount: 0,
        };
      }

      if (message.includes("conflict")) {
        return {
          type: "conflict",
          message: error.message,
          itemCount: 1,
        };
      }

      if (message.includes("validation") || message.includes("invalid")) {
        return {
          type: "validation",
          message: error.message,
          itemCount: 1,
        };
      }

      if (message.includes("server") || message.includes("500") || message.includes("403")) {
        return {
          type: "server",
          message: error.message,
          itemCount: 0,
        };
      }

      return {
        type: "unknown",
        message: error.message,
        itemCount: 0,
      };
    }

    return {
      type: "unknown",
      message: "Ein unbekannter Fehler ist aufgetreten",
      itemCount: 0,
    };
  }, []);

  const sync = useCallback(async () => {
    if (!isOnline()) return;

    setState((prev) => ({ ...prev, isSyncing: true, error: null }));

    try {
      const queue = await getPendingEntries();

      if (queue.length === 0) {
<<<<<<< HEAD
        setState((prev) => ({ ...prev, isSyncing: false, lastSync: new Date() }));
=======
        setState((prev) => ({
          ...prev,
          isSyncing: false,
          lastSync: new Date(),
        }));
>>>>>>> develop
        return;
      }

      const items = queue.map((entry) => ({
        action: "sync_doc_entry" as const,
        payload: entry.payload,
      }));

      await apiClient.syncQueue(items);

      // Clear synced items
      for (const entry of queue) {
        await deleteOfflineEntry(entry.clientId);
      }

      setState((prev) => ({
        ...prev,
        isSyncing: false,
        lastSync: new Date(),
        queuedItems: 0,
        error: null,
      }));
    } catch (error) {
      const syncError = classifyError(error);
      console.error("Sync failed:", syncError);
      setState((prev) => ({ ...prev, isSyncing: false, error: syncError }));
    }
  }, [classifyError]);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  useEffect(() => {
    // Initialize queue count
    updateQueueCount();

    // Watch online status
    const unwatch = watchOnlineStatus((online) => {
      setState((prev) => ({ ...prev, isOnline: online }));

      // Auto-sync when coming online
      if (online) {
        sync();
      }
    });

    return unwatch;
  }, [sync, updateQueueCount]);

  // Watch for sync queue changes
  useEffect(() => {
    const interval = setInterval(updateQueueCount, 5000);
    return () => clearInterval(interval);
  }, [updateQueueCount]);

  return { ...state, sync, updateQueueCount, clearError };
}
