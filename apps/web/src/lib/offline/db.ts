/**
 * IndexedDB abstraction for offline-first sync.
 * Handles doc entries, SIS assessments, care plans, templates with optimistic writes.
 */

export type StoreName = 'doc_entries' | 'sis_assessments' | 'care_plans' | 'care_plan_items' | 'doc_templates' | 'sync_queue';

export interface SyncQueueItem {
  id: string;
  action: 'create' | 'update' | 'delete';
  storeName: StoreName;
  payload: unknown;
  createdAt: number;
  retries: number;
}

export class OfflineDB {
  private db: IDBDatabase | null = null;
  private readonly dbName = 'aivio-doku';
  private readonly version = 1;

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        this.createStores(db);
      };
    });
  }

  private createStores(db: IDBDatabase): void {
    const storeConfigs: Array<[StoreName, IDBObjectStoreParameters]> = [
      ['doc_entries', { keyPath: 'id', indexes: [['userId', false], ['createdAt', false]] }],
      ['sis_assessments', { keyPath: 'id', indexes: [['patientId', false]] }],
      ['care_plans', { keyPath: 'id', indexes: [['patientId', false]] }],
      ['care_plan_items', { keyPath: 'id', indexes: [['carePlanId', false]] }],
      ['doc_templates', { keyPath: 'id' }],
      ['sync_queue', { keyPath: 'id', indexes: [['createdAt', false], ['action', false]] }],
    ];

    storeConfigs.forEach(([name, config]) => {
      if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, { keyPath: config.keyPath });
        config.indexes?.forEach(([indexName, unique]) => {
          store.createIndex(indexName, indexName, { unique });
        });
      }
    });
  }

  async put<T extends Record<string, unknown>>(storeName: StoreName, data: T): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.db) throw new Error('DB not initialized');

      const tx = this.db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const id = (data.id as string) || crypto.randomUUID();
      const request = store.put({ ...data, id, syncedAt: null });

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(id);
    });
  }

  async get<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.db) throw new Error('DB not initialized');

      const tx = this.db.transaction(storeName, 'readonly');
      const request = tx.objectStore(storeName).get(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async query<T>(storeName: StoreName, indexName?: string, value?: unknown): Promise<T[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) throw new Error('DB not initialized');

      const tx = this.db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = indexName && value !== undefined ? store.index(indexName).getAll(value) : store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) throw new Error('DB not initialized');

      const tx = this.db.transaction(storeName, 'readwrite');
      const request = tx.objectStore(storeName).delete(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async queueSync(item: Omit<SyncQueueItem, 'id' | 'createdAt' | 'retries'>): Promise<void> {
    const queueItem: SyncQueueItem = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      retries: 0,
      ...item,
    };
    await this.put('sync_queue', queueItem);
  }

  async getSyncQueue(): Promise<SyncQueueItem[]> {
    return this.query<SyncQueueItem>('sync_queue');
  }

  async clearSyncItem(id: string): Promise<void> {
    await this.delete('sync_queue', id);
  }
}

export const offlineDB = new OfflineDB();
