interface OfflineDocEntry {
  clientId: string;
  payload: {
    patientId: string;
    docType: string;
    content: Record<string, unknown>;
    status: string;
  };
  status: "pending" | "syncing" | "synced" | "error";
  createdAt: Date;
  retryCount: number;
  lastError?: string;
}

const DB_NAME = "aivio_offline";
const DB_VERSION = 1;
const STORE_NAME = "doc_entries";

let db: IDBDatabase | null = null;

export async function initOfflineDb(): Promise<IDBDatabase> {
  if (db) return db;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "clientId" });
      }
    };
  });
}

export async function addOfflineEntry(entry: OfflineDocEntry): Promise<void> {
  const database = await initOfflineDb();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(entry);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

export async function getPendingEntries(): Promise<OfflineDocEntry[]> {
  const database = await initOfflineDb();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const entries = (request.result || []).filter(
        (entry: OfflineDocEntry) => entry.status === "pending",
      );
      resolve(entries);
    };
  });
}

export async function deleteOfflineEntry(clientId: string): Promise<void> {
  const database = await initOfflineDb();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(clientId);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

export async function getAllOfflineEntries(): Promise<OfflineDocEntry[]> {
  const database = await initOfflineDb();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      resolve(request.result || []);
    };
  });
}
