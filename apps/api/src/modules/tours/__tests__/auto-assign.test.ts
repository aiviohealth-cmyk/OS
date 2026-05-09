import { describe, it, expect } from "vitest";

// ─── Haversine helper (extracted for unit testing) ──────────────────────────

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function travelTimeMinutes(distanceKm: number): number {
  return (distanceKm / 30) * 60;
}

// ─── VRP greedy insertion logic (pure, no DB) ────────────────────────────────

type TestVisit = {
  id: string;
  lat: number | null;
  lng: number | null;
};

type InsertionResult = {
  afterIndex: number;
  travelDeltaKm: number;
};

function bestInsertionIndex(
  visit: TestVisit,
  chain: TestVisit[],
): InsertionResult {
  const { lat: vLat, lng: vLng } = visit;

  if (vLat === null || vLng === null || chain.length === 0) {
    return { afterIndex: chain.length - 1, travelDeltaKm: 0 };
  }

  let bestCost = Number.POSITIVE_INFINITY;
  let bestIdx = -1;

  for (let i = -1; i < chain.length; i++) {
    const prev = i >= 0 ? chain[i] : null;
    const next = i + 1 < chain.length ? chain[i + 1] : null;

    let addedKm = 0;
    let removedKm = 0;

    if (prev?.lat != null && prev?.lng != null) {
      addedKm += haversineKm(prev.lat, prev.lng, vLat, vLng);
    }
    if (next?.lat != null && next?.lng != null) {
      addedKm += haversineKm(vLat, vLng, next.lat, next.lng);
      if (prev?.lat != null && prev?.lng != null) {
        removedKm = haversineKm(prev.lat, prev.lng, next.lat, next.lng);
      }
    }

    const delta = addedKm - removedKm;
    if (delta < bestCost) {
      bestCost = delta;
      bestIdx = i;
    }
  }

  return { afterIndex: bestIdx, travelDeltaKm: Math.max(0, bestCost) };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("haversineKm", () => {
  it("returns 0 for same point", () => {
    expect(haversineKm(51.5, 7.0, 51.5, 7.0)).toBe(0);
  });

  it("returns approx 111km per degree latitude", () => {
    const km = haversineKm(51.0, 7.0, 52.0, 7.0);
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(112);
  });

  it("is symmetric", () => {
    const a = haversineKm(51.5, 7.0, 51.6, 7.1);
    const b = haversineKm(51.6, 7.1, 51.5, 7.0);
    expect(Math.abs(a - b)).toBeLessThan(0.001);
  });

  it("computes Dortmund to Cologne (~75km straight-line)", () => {
    // Dortmund Hbf ≈ 51.518, 7.459 — Cologne Hbf ≈ 50.943, 6.959
    const km = haversineKm(51.518, 7.459, 50.943, 6.959);
    expect(km).toBeGreaterThan(65);
    expect(km).toBeLessThan(85);
  });
});

describe("travelTimeMinutes", () => {
  it("30km at 30km/h = 60 minutes", () => {
    expect(travelTimeMinutes(30)).toBe(60);
  });

  it("0km = 0 minutes", () => {
    expect(travelTimeMinutes(0)).toBe(0);
  });
});

describe("bestInsertionIndex", () => {
  it("returns -1 as afterIndex for empty chain (prepend)", () => {
    const visit: TestVisit = { id: "v1", lat: 51.5, lng: 7.0 };
    const result = bestInsertionIndex(visit, []);
    expect(result.afterIndex).toBe(-1);
    expect(result.travelDeltaKm).toBe(0);
  });

  it("inserts between two visits if that minimises distance", () => {
    // Linear layout: A(0,0) → C(0,2). Insert B(0,1) — should go between A and C
    const A: TestVisit = { id: "A", lat: 0, lng: 0 };
    const C: TestVisit = { id: "C", lat: 0, lng: 2 };
    const B: TestVisit = { id: "B", lat: 0, lng: 1 };

    const result = bestInsertionIndex(B, [A, C]);
    // afterIndex=0 means insert after A (before C)
    expect(result.afterIndex).toBe(0);
    // Delta should be near 0 (B is exactly between A and C on a straight line)
    expect(result.travelDeltaKm).toBeLessThan(1);
  });

  it("appends when visit is beyond chain end", () => {
    const A: TestVisit = { id: "A", lat: 51.5, lng: 7.0 };
    const B: TestVisit = { id: "B", lat: 51.6, lng: 7.0 };
    const C: TestVisit = { id: "C", lat: 51.7, lng: 7.0 }; // further north

    const result = bestInsertionIndex(C, [A, B]);
    // C is furthest north — cheapest to append after B
    expect(result.afterIndex).toBe(1);
  });

  it("handles null coordinates gracefully (no-geo fallback)", () => {
    const visit: TestVisit = { id: "v1", lat: null, lng: null };
    const chain: TestVisit[] = [{ id: "A", lat: 51.5, lng: 7.0 }];
    const result = bestInsertionIndex(visit, chain);
    // Falls back to last position
    expect(result.afterIndex).toBe(0);
  });
});

describe("auto-assign greedy VRP simulation", () => {
  it("assigns 3 visits to nearest tour minimising travel", () => {
    // Simulate two tours at different ends of a city
    // Tour A staff near Dortmund, Tour B staff near Bochum
    // 3 visits: 2 near Dortmund, 1 near Bochum
    // Expect visits 1+2 → Tour A, visit 3 → Tour B

    const tourAVisits: TestVisit[] = [{ id: "A0", lat: 51.514, lng: 7.465 }]; // Dortmund
    const tourBVisits: TestVisit[] = [{ id: "B0", lat: 51.481, lng: 7.22 }]; // Bochum

    const unassigned: TestVisit[] = [
      { id: "V1", lat: 51.52, lng: 7.47 }, // near Dortmund
      { id: "V2", lat: 51.51, lng: 7.46 }, // near Dortmund
      { id: "V3", lat: 51.48, lng: 7.23 }, // near Bochum
    ];

    const assignments: Array<{ visitId: string; tour: "A" | "B" }> = [];

    for (const visit of unassigned) {
      const scoreA = bestInsertionIndex(visit, tourAVisits);
      const scoreB = bestInsertionIndex(visit, tourBVisits);

      if (scoreA.travelDeltaKm <= scoreB.travelDeltaKm) {
        tourAVisits.push(visit);
        assignments.push({ visitId: visit.id, tour: "A" });
      } else {
        tourBVisits.push(visit);
        assignments.push({ visitId: visit.id, tour: "B" });
      }
    }

    const toA = assignments.filter((a) => a.tour === "A").map((a) => a.visitId);
    const toB = assignments.filter((a) => a.tour === "B").map((a) => a.visitId);

    expect(toA).toContain("V1");
    expect(toA).toContain("V2");
    expect(toB).toContain("V3");
  });
});
