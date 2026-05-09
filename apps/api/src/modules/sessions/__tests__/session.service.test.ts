import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock @aivio/db before importing the service
vi.mock("@aivio/db", async () => {
  const actual = await vi.importActual<typeof import("@aivio/db")>("@aivio/db");
  return {
    ...actual,
    createTenantDb: vi.fn(),
  };
});

import { createTenantDb } from "@aivio/db";
import { SessionService } from "../services/session.service.js";

const TENANT_ID = "tenant-001" as any;
const STAFF_ID = "staff-001";
const PATIENT_ID = "patient-001";

function makeMockDb(overrides: Record<string, any> = {}) {
  const mockInsert = vi.fn().mockReturnThis();
  const mockValues = vi.fn().mockReturnThis();
  const mockReturning = vi.fn();
  const mockUpdate = vi.fn().mockReturnThis();
  const mockSet = vi.fn().mockReturnThis();
  const mockWhere = vi.fn().mockReturnThis();

  return {
    query: {
      sessions: { findFirst: vi.fn(), findMany: vi.fn() },
      sessionTranscriptionChunks: { findMany: vi.fn() },
    },
    insert: mockInsert.mockReturnValue({
      values: mockValues.mockReturnValue({ returning: mockReturning }),
    }),
    update: mockUpdate.mockReturnValue({
      set: mockSet.mockReturnValue({
        where: mockWhere.mockReturnValue({ returning: mockReturning }),
      }),
    }),
    ...overrides,
  };
}

describe("SessionService — start", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a new session", async () => {
    const newSession = {
      id: "session-001",
      patientId: PATIENT_ID,
      status: "active",
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(null);
    (db as any).insert().values().returning.mockResolvedValue([newSession]);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.start(
      { patientId: PATIENT_ID, geofenceTrigger: false },
      STAFF_ID,
    );

    expect(result).toEqual(newSession);
  });

  it("returns existing session when sessionLocalId already exists (idempotent)", async () => {
    const existing = {
      id: "session-existing",
      patientId: PATIENT_ID,
      sessionLocalId: "local-001",
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(existing);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.start(
      {
        patientId: PATIENT_ID,
        geofenceTrigger: false,
        sessionLocalId: "local-001",
      },
      STAFF_ID,
    );

    expect(result).toEqual(existing);
    expect(db.insert).not.toHaveBeenCalled();
  });
});

describe("SessionService — stop", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stops an active session", async () => {
    const activeSession = {
      id: "session-001",
      status: "active",
      staffId: STAFF_ID,
    };
    const stoppedSession = {
      ...activeSession,
      status: "stopped",
      endReason: "manual",
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(activeSession);
    (db as any)
      .update()
      .set()
      .where()
      .returning.mockResolvedValue([stoppedSession]);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.stop(
      "session-001",
      { endReason: "manual" },
      STAFF_ID,
    );

    expect(result.status).toBe("stopped");
  });

  it("throws when session not found", async () => {
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(null);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    await expect(
      service.stop("missing", { endReason: "manual" }, STAFF_ID),
    ).rejects.toThrow("not found");
  });

  it("throws when session is already stopped", async () => {
    const stoppedSession = {
      id: "session-001",
      status: "stopped",
      staffId: STAFF_ID,
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(stoppedSession);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    await expect(
      service.stop("session-001", { endReason: "manual" }, STAFF_ID),
    ).rejects.toThrow("not active");
  });
});

describe("SessionService — get", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns session with transcription chunks", async () => {
    const session = { id: "session-001", patientId: PATIENT_ID };
    const chunks = [{ id: "chunk-001", sessionId: "session-001" }];
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(session);
    db.query.sessionTranscriptionChunks.findMany.mockResolvedValue(chunks);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.get("session-001");

    expect(result).toMatchObject({
      id: "session-001",
      transcriptionChunks: chunks,
    });
  });

  it("returns null for unknown session", async () => {
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(null);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.get("missing");

    expect(result).toBeNull();
  });
});

describe("SessionService — addTranscription", () => {
  beforeEach(() => vi.clearAllMocks());

  it("adds a chunk to an active session", async () => {
    const activeSession = {
      id: "session-001",
      status: "active",
      staffId: STAFF_ID,
    };
    const chunk = { id: "chunk-001", sessionId: "session-001" };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(activeSession);
    (db as any).insert().values().returning.mockResolvedValue([chunk]);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.addTranscription(
      "session-001",
      { rawText: "test", chunkIndex: 0 },
      STAFF_ID,
    );
    expect(result).toEqual(chunk);
  });

  it("throws when session is already released", async () => {
    const releasedSession = {
      id: "session-001",
      status: "released",
      staffId: STAFF_ID,
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(releasedSession);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    await expect(
      service.addTranscription("session-001", { chunkIndex: 0 }, STAFF_ID),
    ).rejects.toThrow("released");
  });
});

describe("SessionService — release", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates doc entry and marks session released", async () => {
    const stoppedSession = {
      id: "session-001",
      status: "stopped",
      staffId: STAFF_ID,
      patientId: PATIENT_ID,
    };
    const docEntry = { id: "doc-001", docType: "VISIT_NOTE" };
    const releasedSession = {
      ...stoppedSession,
      status: "released",
      docEntryId: "doc-001",
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(stoppedSession);
    // First insert = doc entry, second update = session
    (db as any)
      .insert()
      .values()
      .returning.mockResolvedValueOnce([docEntry])
      .mockResolvedValueOnce([releasedSession]);
    (db as any)
      .update()
      .set()
      .where()
      .returning.mockResolvedValue([releasedSession]);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const result = await service.release(
      "session-001",
      { pflegebericht: "Alles gut", completedLeistungen: ["LK 1"] },
      STAFF_ID,
    );

    expect(result.session.status).toBe("released");
    expect(result.docEntry).toEqual(docEntry);
  });

  it("throws when session is already released", async () => {
    const releasedSession = {
      id: "session-001",
      status: "released",
      staffId: STAFF_ID,
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(releasedSession);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    await expect(service.release("session-001", {}, STAFF_ID)).rejects.toThrow(
      "already released",
    );
  });

  it("throws when session is still active (not stopped)", async () => {
    const activeSession = {
      id: "session-001",
      status: "active",
      staffId: STAFF_ID,
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(activeSession);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    await expect(service.release("session-001", {}, STAFF_ID)).rejects.toThrow(
      "must be stopped",
    );
  });
});

describe("SessionService — sync (idempotency)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a new session when sessionLocalId not seen before", async () => {
    const newSession = {
      id: "session-new",
      patientId: PATIENT_ID,
      sessionLocalId: "local-001",
    };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(null);
    (db as any).insert().values().returning.mockResolvedValue([newSession]);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const results = await service.sync(
      [
        {
          sessionLocalId: "local-001",
          patientId: PATIENT_ID,
          geofenceTrigger: false,
          startedAt: "2026-05-02T08:00:00.000Z",
          status: "stopped",
        },
      ],
      STAFF_ID,
    );

    expect(results[0]).toMatchObject({
      sessionLocalId: "local-001",
      status: "created",
    });
  });

  it("returns skipped when sessionLocalId already exists", async () => {
    const existing = { id: "session-existing", sessionLocalId: "local-001" };
    const db = makeMockDb();
    db.query.sessions.findFirst.mockResolvedValue(existing);
    vi.mocked(createTenantDb).mockResolvedValue(db as any);

    const service = new SessionService(TENANT_ID);
    const results = await service.sync(
      [
        {
          sessionLocalId: "local-001",
          patientId: PATIENT_ID,
          geofenceTrigger: false,
          startedAt: "2026-05-02T08:00:00.000Z",
          status: "stopped",
        },
      ],
      STAFF_ID,
    );

    expect(results[0]).toMatchObject({
      sessionLocalId: "local-001",
      status: "skipped",
    });
    expect(db.insert).not.toHaveBeenCalled();
  });
});
