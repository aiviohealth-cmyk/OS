import { describe, expect, it } from "vitest";

// Budget summary unit tests — pure logic, no DB

function countBits(bitmask: number): number {
  let count = 0;
  let n = bitmask;
  while (n) {
    count += n & 1;
    n >>= 1;
  }
  return count;
}

function computeMonthlyVisits(wochentagBitmask: number, weeksPerMonth = 4.33): number {
  return countBits(wochentagBitmask) * weeksPerMonth;
}

interface Einsatz {
  sgbParagraf: string;
  wochentagBitmask: number;
  priceCents: number;
}

function buildBudgetSummary(einsaetze: Einsatz[]) {
  const map = new Map<string, number>();
  for (const e of einsaetze) {
    const visits = computeMonthlyVisits(e.wochentagBitmask);
    const cost = Math.round(e.priceCents * visits);
    map.set(e.sgbParagraf, (map.get(e.sgbParagraf) ?? 0) + cost);
  }
  return Array.from(map.entries()).map(([sgbParagraf, plannedCents]) => ({
    sgbParagraf,
    plannedCents,
  }));
}

describe("countBits — wochentag bitmask", () => {
  it("0b0000001 = 1 day (Montag)", () => expect(countBits(0b0000001)).toBe(1));
  it("0b0111110 = 5 days (Di–Sa)", () => expect(countBits(0b0111110)).toBe(5));
  it("0b1111111 = 7 days (all week)", () => expect(countBits(0b1111111)).toBe(7));
  it("0 = 0 days", () => expect(countBits(0)).toBe(0));
  it("0b0101010 = 3 days (alternating)", () => expect(countBits(0b0101010)).toBe(3));
});

describe("computeMonthlyVisits", () => {
  it("1 day/week → ~4.33 visits/month", () => {
    expect(computeMonthlyVisits(0b0000001)).toBeCloseTo(4.33, 1);
  });

  it("5 days/week → ~21.65 visits/month", () => {
    expect(computeMonthlyVisits(0b0111110)).toBeCloseTo(21.65, 1);
  });

  it("7 days/week → ~30.31 visits/month", () => {
    expect(computeMonthlyVisits(0b1111111)).toBeCloseTo(30.31, 1);
  });
});

describe("buildBudgetSummary — aggregation by SGB paragraf", () => {
  it("aggregates single SGB category correctly", () => {
    const result = buildBudgetSummary([
      { sgbParagraf: "§36 SGB XI", wochentagBitmask: 0b0000001, priceCents: 1000 },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].sgbParagraf).toBe("§36 SGB XI");
    // 1 day × 4.33 weeks × 1000 cents = ~4330
    expect(result[0].plannedCents).toBeGreaterThan(4000);
    expect(result[0].plannedCents).toBeLessThan(5000);
  });

  it("groups multiple einsaetze under same SGB paragraf", () => {
    const result = buildBudgetSummary([
      { sgbParagraf: "§36 SGB XI", wochentagBitmask: 0b0000001, priceCents: 500 },
      { sgbParagraf: "§36 SGB XI", wochentagBitmask: 0b0000001, priceCents: 500 },
    ]);
    expect(result).toHaveLength(1);
    // Both should sum up
    const singleVisit = Math.round(500 * computeMonthlyVisits(0b0000001));
    expect(result[0].plannedCents).toBe(singleVisit * 2);
  });

  it("separates §36 and §45b into different categories", () => {
    const result = buildBudgetSummary([
      { sgbParagraf: "§36 SGB XI", wochentagBitmask: 0b0000111, priceCents: 1000 },
      { sgbParagraf: "§45b SGB XI", wochentagBitmask: 0b0000001, priceCents: 800 },
    ]);
    expect(result).toHaveLength(2);
    const sgb36 = result.find((r) => r.sgbParagraf === "§36 SGB XI");
    const sgb45b = result.find((r) => r.sgbParagraf === "§45b SGB XI");
    expect(sgb36).toBeDefined();
    expect(sgb45b).toBeDefined();
    expect(sgb36!.plannedCents).toBeGreaterThan(sgb45b!.plannedCents);
  });

  it("returns empty array for no einsaetze", () => {
    expect(buildBudgetSummary([])).toHaveLength(0);
  });

  it("handles zero price correctly", () => {
    const result = buildBudgetSummary([
      { sgbParagraf: "§36 SGB XI", wochentagBitmask: 0b1111111, priceCents: 0 },
    ]);
    expect(result[0].plannedCents).toBe(0);
  });
});
