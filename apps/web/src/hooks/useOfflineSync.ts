/**
 * Hook for managing offline sync state and operations.
 * Provides UI with real-time sync status, queue management, and error handling.
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import { offlineDB, type SyncQueueItem } from '@/lib/offline/db';
import { watchOnlineStatus, isOnline } from '@/lib/offline/service-worker';
import { apiClient } from '@/lib/api/client';
import type { SyncState } from '@/lib/types';

export function useOfflineSync() {
  const [state, setState] = useState<SyncState>({
    isOnline: typeof window !== 'undefined' ? isOnline() : false,
    queuedItems: 0,
    isSyncing: false,
  });

  const updateQueueCount = useCallback(async () => {
    const queue = await offlineDB.getSyncQueue();
    setState((prev) => ({ ...prev, queuedItems: queue.length }));
  }, []);

  const sync = useCallback(async () => {
    if (!isOnline()) return;

    setState((prev) => ({ ...prev, isSyncing: true }));

    try {
      const queue = await offlineDB.getSyncQueue();

      if (queue.length === 0) {
        setState((prev) => ({ ...prev, isSyncing: false, lastSync: new Date() }));
        return;
      }

      const items = queue.map((item) => ({
        action: item.action,
        payload: item.payload,
      }));

      await apiClient.syncQueue(items);

      // Clear synced items
      for (const item of queue) {
        await offlineDB.clearSyncItem(item.id);
      }

      setState((prev) => ({
        ...prev,
        isSyncing: false,
        lastSync: new Date(),
        queuedItems: 0,
      }));
    } catch (error) {
      console.error('Sync failed:', error);
      setState((prev) => ({ ...prev, isSyncing: false }));
    }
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

  return { ...state, sync, updateQueueCount };
}
