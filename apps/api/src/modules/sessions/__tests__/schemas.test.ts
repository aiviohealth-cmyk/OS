import { describe, it, expect } from "vitest";
import {
  SessionStartSchema,
  SessionStopSchema,
  SessionTranscriptionSchema,
  SessionReleaseSchema,
  SessionSyncSchema,
} from "../schemas/index.js";

describe("SessionStartSchema", () => {
  const validBase = {
    patientId: "patient-001",
    geofenceTrigger: true,
    startLat: 51.5,
    startLng: 7.4,
  };

  it("accepts valid start payload", () => {
    expect(SessionStartSchema.safeParse(validBase).success).toBe(true);
  });

  it("defaults geofenceTrigger to false", () => {
    const result = SessionStartSchema.safeParse({ patientId: "p1" });
    expect(result.success && result.data.geofenceTrigger).toBe(false);
  });

  it("accepts optional sessionLocalId", () => {
    const result = SessionStartSchema.safeParse({
      ...validBase,
      sessionLocalId: "local-abc",
    });
    expect(result.success).toBe(true);
  });

  it("rejects sessionLocalId exceeding 64 chars", () => {
    const result = SessionStartSchema.safeParse({
      ...validBase,
      sessionLocalId: "x".repeat(65),
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing patientId", () => {
    expect(
      SessionStartSchema.safeParse({ geofenceTrigger: false }).success,
    ).toBe(false);
  });
});

describe("SessionStopSchema", () => {
  it("accepts geofence_exit", () => {
    expect(
      SessionStopSchema.safeParse({ endReason: "geofence_exit" }).success,
    ).toBe(true);
  });

  it("accepts manual", () => {
    expect(SessionStopSchema.safeParse({ endReason: "manual" }).success).toBe(
      true,
    );
  });

  it("rejects unknown end reason", () => {
    expect(SessionStopSchema.safeParse({ endReason: "timeout" }).success).toBe(
      false,
    );
  });
});

describe("SessionTranscriptionSchema", () => {
  it("accepts full payload", () => {
    const result = SessionTranscriptionSchema.safeParse({
      rawText: "Blutdruck 125/80",
      extractedVitalSigns: { systolic: 125, diastolic: 80 },
      extractedLeistungen: ["LK 1", "LK 4"],
      chunkIndex: 0,
      clientTimestamp: "2026-05-02T09:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty payload (defaults chunkIndex to 0)", () => {
    const result = SessionTranscriptionSchema.safeParse({});
    expect(result.success).toBe(true);
    expect(result.success && result.data.chunkIndex).toBe(0);
  });

  it("rejects negative chunkIndex", () => {
    expect(
      SessionTranscriptionSchema.safeParse({ chunkIndex: -1 }).success,
    ).toBe(false);
  });

  it("rejects invalid clientTimestamp", () => {
    expect(
      SessionTranscriptionSchema.safeParse({ clientTimestamp: "not-a-date" })
        .success,
    ).toBe(false);
  });
});

describe("SessionReleaseSchema", () => {
  it("accepts full release payload", () => {
    const result = SessionReleaseSchema.safeParse({
      vitalSigns: { systolic: 130 },
      completedLeistungen: ["LK 1"],
      pflegebericht: "Patient war kooperativ",
      zusatzleistungen: [
        { code: "Z1", description: "Wundversorgung Arm", confirmed: true },
      ],
      uncompletedLeistungen: [{ code: "LK 3", reason: "Patient verweigert" }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty payload", () => {
    expect(SessionReleaseSchema.safeParse({}).success).toBe(true);
  });

  it("rejects zusatzleistung without confirmed field", () => {
    const result = SessionReleaseSchema.safeParse({
      zusatzleistungen: [{ code: "Z1", description: "test" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("SessionSyncSchema", () => {
  const validSession = {
    sessionLocalId: "local-001",
    patientId: "patient-001",
    geofenceTrigger: false,
    startedAt: "2026-05-02T08:00:00.000Z",
    stoppedAt: "2026-05-02T09:00:00.000Z",
    endReason: "manual" as const,
    status: "stopped" as const,
  };

  it("accepts valid sync payload", () => {
    expect(
      SessionSyncSchema.safeParse({ sessions: [validSession] }).success,
    ).toBe(true);
  });

  it("rejects empty sessions array", () => {
    expect(SessionSyncSchema.safeParse({ sessions: [] }).success).toBe(false);
  });

  it("rejects sessions array exceeding 100", () => {
    const tooMany = Array.from({ length: 101 }, (_, i) => ({
      ...validSession,
      sessionLocalId: `local-${i}`,
    }));
    expect(SessionSyncSchema.safeParse({ sessions: tooMany }).success).toBe(
      false,
    );
  });

  it("accepts sessions with transcription chunks", () => {
    const result = SessionSyncSchema.safeParse({
      sessions: [
        {
          ...validSession,
          transcriptionChunks: [
            {
              rawText: "test",
              chunkIndex: 0,
              clientTimestamp: "2026-05-02T08:30:00.000Z",
            },
          ],
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects session without sessionLocalId", () => {
    const { sessionLocalId, ...rest } = validSession;
    expect(SessionSyncSchema.safeParse({ sessions: [rest] }).success).toBe(
      false,
    );
  });
});
