export interface OfflineVitalSign {
  clientId: string;
  patientId: string;
  recordedAt: string;
  systolicBp?: number;
  diastolicBp?: number;
  pulse?: number;
  temperature?: number;
  bloodGlucose?: number;
  o2Saturation?: number;
  weight?: number;
  painNrs?: number;
  notes?: string;
  status: "pending" | "syncing" | "synced" | "error";
  createdAt: string;
  retryCount: number;
  lastError?: string;
}

export interface OfflineExpertAssessment {
  clientId: string;
  patientId: string;
  standardType: string;
  assessmentDate: string;
  data: Record<string, unknown>;
  score?: number;
  riskLevel?: string;
  status: "pending" | "syncing" | "synced" | "error";
  createdAt: string;
  retryCount: number;
  lastError?: string;
}

const DB_NAME = "aivio_doku";
const DB_VERSION = 1;
const VITALS_STORE = "vital_signs";
const EXPERT_STORE = "expert_assessments";

let db: IDBDatabase | null = null;

export async function initDokuDb(): Promise<IDBDatabase> {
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
      if (!database.objectStoreNames.contains(VITALS_STORE)) {
<<<<<<< HEAD
        const vitalsStore = database.createObjectStore(VITALS_STORE, { keyPath: "clientId" });
=======
        const vitalsStore = database.createObjectStore(VITALS_STORE, {
          keyPath: "clientId",
        });
>>>>>>> develop
        vitalsStore.createIndex("patientId", "patientId", { unique: false });
        vitalsStore.createIndex("status", "status", { unique: false });
      }
      if (!database.objectStoreNames.contains(EXPERT_STORE)) {
<<<<<<< HEAD
        const expertStore = database.createObjectStore(EXPERT_STORE, { keyPath: "clientId" });
=======
        const expertStore = database.createObjectStore(EXPERT_STORE, {
          keyPath: "clientId",
        });
>>>>>>> develop
        expertStore.createIndex("patientId", "patientId", { unique: false });
        expertStore.createIndex("status", "status", { unique: false });
      }
    };
  });
}

export async function saveVitalSignOffline(entry: OfflineVitalSign): Promise<void> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(VITALS_STORE, "readwrite");
    tx.objectStore(VITALS_STORE).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineVitalsForPatient(patientId: string): Promise<OfflineVitalSign[]> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(VITALS_STORE, "readonly");
    const index = tx.objectStore(VITALS_STORE).index("patientId");
    const request = index.getAll(IDBKeyRange.only(patientId));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || []);
  });
}

export async function getPendingVitals(): Promise<OfflineVitalSign[]> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(VITALS_STORE, "readonly");
    const index = tx.objectStore(VITALS_STORE).index("status");
    const request = index.getAll(IDBKeyRange.only("pending"));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || []);
  });
}

export async function updateVitalStatus(
  clientId: string,
  status: OfflineVitalSign["status"],
  lastError?: string
): Promise<void> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(VITALS_STORE, "readwrite");
    const store = tx.objectStore(VITALS_STORE);
    const getReq = store.get(clientId);
    getReq.onsuccess = () => {
      if (getReq.result) {
        store.put({ ...getReq.result, status, lastError });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveExpertAssessmentOffline(entry: OfflineExpertAssessment): Promise<void> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(EXPERT_STORE, "readwrite");
    tx.objectStore(EXPERT_STORE).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineExpertAssessmentsForPatient(
  patientId: string
): Promise<OfflineExpertAssessment[]> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(EXPERT_STORE, "readonly");
    const index = tx.objectStore(EXPERT_STORE).index("patientId");
    const request = index.getAll(IDBKeyRange.only(patientId));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || []);
  });
}

export async function getPendingExpertAssessments(): Promise<OfflineExpertAssessment[]> {
  const database = await initDokuDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(EXPERT_STORE, "readonly");
    const index = tx.objectStore(EXPERT_STORE).index("status");
    const request = index.getAll(IDBKeyRange.only("pending"));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || []);
  });
}

export function countPendingItems(
  vitals: OfflineVitalSign[],
  experts: OfflineExpertAssessment[]
): number {
  return (
    vitals.filter((v) => v.status === "pending").length +
    experts.filter((e) => e.status === "pending").length
  );
}
