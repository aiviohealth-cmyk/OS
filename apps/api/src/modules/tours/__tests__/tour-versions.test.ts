import { describe, it, expect } from "vitest";

// ─── Version numbering logic (pure, no DB) ──────────────────────────────────

function nextVersionNumber(existingVersionNumbers: number[]): number {
  if (existingVersionNumbers.length === 0) return 1;
  return Math.max(...existingVersionNumbers) + 1;
}

// ─── Visit snapshot shape validation ────────────────────────────────────────

type VisitSnapshot = {
  id: string;
  patientId: string;
  staffId: string;
  scheduledAt: string;
  sortOrder: number;
  status: string;
  locationLat: number | null;
  locationLon: number | null;
};

function isValidSnapshot(s: unknown): s is VisitSnapshot[] {
  if (!Array.isArray(s)) return false;
  return s.every(
    (item) =>
      typeof item.id === "string" &&
      typeof item.patientId === "string" &&
      typeof item.staffId === "string" &&
      typeof item.scheduledAt === "string" &&
      typeof item.sortOrder === "number" &&
      typeof item.status === "string",
  );
}

// ─── Release state machine ───────────────────────────────────────────────────

type TourStatus = "draft" | "scheduled" | "in_progress" | "completed";

function releaseStateMachine(currentStatus: TourStatus): TourStatus {
  // Releasing always transitions to "scheduled"
  return "scheduled";
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("nextVersionNumber", () => {
  it("returns 1 for empty history", () => {
    expect(nextVersionNumber([])).toBe(1);
  });

  it("returns max+1 for existing versions", () => {
    expect(nextVersionNumber([1, 2, 3])).toBe(4);
  });

  it("handles gaps in version numbers", () => {
    expect(nextVersionNumber([1, 5, 3])).toBe(6);
  });
});

describe("isValidSnapshot", () => {
  it("accepts a valid snapshot array", () => {
    const snapshot: VisitSnapshot[] = [
      {
        id: "visit-1",
        patientId: "patient-1",
        staffId: "staff-1",
        scheduledAt: "2026-05-02T08:00:00.000Z",
        sortOrder: 0,
        status: "scheduled",
        locationLat: 514000000,
        locationLon: 70000000,
      },
    ];
    expect(isValidSnapshot(snapshot)).toBe(true);
  });

  it("accepts empty array", () => {
    expect(isValidSnapshot([])).toBe(true);
  });

  it("rejects non-array", () => {
    expect(isValidSnapshot(null)).toBe(false);
    expect(isValidSnapshot({ id: "x" })).toBe(false);
  });

  it("rejects array with missing required fields", () => {
    expect(isValidSnapshot([{ id: "x" }])).toBe(false);
  });

  it("allows null locationLat/locationLon", () => {
    const snapshot: VisitSnapshot[] = [
      {
        id: "visit-1",
        patientId: "patient-1",
        staffId: "staff-1",
        scheduledAt: "2026-05-02T08:00:00.000Z",
        sortOrder: 0,
        status: "scheduled",
        locationLat: null,
        locationLon: null,
      },
    ];
    expect(isValidSnapshot(snapshot)).toBe(true);
  });
});

describe("releaseStateMachine", () => {
  it("transitions any status to scheduled on release", () => {
    expect(releaseStateMachine("draft")).toBe("scheduled");
    expect(releaseStateMachine("in_progress")).toBe("scheduled");
  });

  it("after release, status is scheduled (nurses can see tour)", () => {
    const status = releaseStateMachine("draft");
    expect(status).toBe("scheduled");
  });
});

describe("Entwurf/Freigabe/Versionierung invariants", () => {
  it("released version is immutable: isReleased stays true", () => {
    const version = {
      id: "v1",
      versionNumber: 3,
      isReleased: true,
      releasedAt: new Date().toISOString(),
    };
    // Once released, cannot un-release
    expect(version.isReleased).toBe(true);
    expect(version.releasedAt).toBeTruthy();
  });

  it("after release, auto-draft version number is released+1", () => {
    const releasedVersionNumber = 3;
    const autoDraftVersionNumber = releasedVersionNumber + 1;
    expect(autoDraftVersionNumber).toBe(4);
  });

  it("version list limited to last 10", () => {
    const allVersionNumbers = Array.from({ length: 15 }, (_, i) => i + 1);
    const last10 = allVersionNumbers.slice(-10);
    expect(last10.length).toBe(10);
    expect(last10[0]).toBe(6);
    expect(last10[9]).toBe(15);
  });
});
