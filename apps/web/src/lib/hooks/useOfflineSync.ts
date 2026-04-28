"use client";

import { useEffect, useState, useCallback } from "react";
import { getPendingEntries, deleteOfflineEntry } from "../offline/db.js";
import { docClient } from "../api/documentation.js";

export function useOfflineSync() {
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "error">("idle");
  const [pendingCount, setPendingCount] = useState(0);

  const syncPendingEntries = useCallback(async () => {
    if (!navigator.onLine) return;

    try {
      setSyncStatus("syncing");
      const pending = await getPendingEntries();
      
      if (pending.length === 0) {
        setSyncStatus("idle");
        return;
      }

      const result = await docClient.bulkSyncEntries(
        pending.map((entry) => entry.payload)
      );

      for (const synced of result.synced) {
        await deleteOfflineEntry(synced.clientId);
      }

      setPendingCount(Math.max(0, pending.length - result.synced.length));
      setSyncStatus("idle");
    } catch (error) {
      setSyncStatus("error");
      console.error("Sync failed:", error);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Sync when online
    window.addEventListener("online", syncPendingEntries);
    if (navigator.onLine) {
      syncPendingEntries();
    }

    return () => {
      window.removeEventListener("online", syncPendingEntries);
    };
  }, [syncPendingEntries]);

  useEffect(() => {
    // Update pending count periodically
    const updateCount = async () => {
      const pending = await getPendingEntries();
      setPendingCount(pending.length);
    };

    const interval = setInterval(updateCount, 5000);
    updateCount();

    return () => clearInterval(interval);
  }, []);

  return { syncStatus, pendingCount, syncNow: syncPendingEntries };
}
