import { describe, it, expect } from "vitest";

// Unit tests for SOLL/IST calculation helpers (no DB required)

function workingDaysInMonth(year: number, month: number): number {
  const days = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, month - 1, d).getDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}

function shiftDurationHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  let mins = (eh ?? 0) * 60 + (em ?? 0) - ((sh ?? 0) * 60 + (sm ?? 0));
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

function calcStatus(soll: number, ist: number): "green" | "yellow" | "red" {
  if (soll === 0) return "green";
  const pct = Math.abs((ist - soll) / soll) * 100;
  if (pct <= 5) return "green";
  if (pct <= 15) return "yellow";
  return "red";
}

describe("SOLL/IST helpers", () => {
  it("counts working days correctly for May 2026", () => {
    expect(workingDaysInMonth(2026, 5)).toBe(21);
  });

  it("calculates shift duration for standard 8h shift", () => {
    expect(shiftDurationHours("07:00", "15:00")).toBe(8);
  });

  it("calculates shift duration for overnight shift", () => {
    expect(shiftDurationHours("22:00", "06:00")).toBe(8);
  });

  it("returns green when deviation ≤5%", () => {
    expect(calcStatus(80, 80)).toBe("green");
    expect(calcStatus(80, 82)).toBe("green"); // +2.5%
    expect(calcStatus(80, 76)).toBe("green"); // -5%
  });

  it("returns yellow when deviation 5–15%", () => {
    expect(calcStatus(80, 70)).toBe("yellow"); // -12.5%
    expect(calcStatus(80, 88)).toBe("yellow"); // +10%
  });

  it("returns red when deviation >15%", () => {
    expect(calcStatus(80, 60)).toBe("red"); // -25%
    expect(calcStatus(80, 95)).toBe("red"); // +18.75%
  });

  it("returns green for soll=0 (no contract hours)", () => {
    expect(calcStatus(0, 10)).toBe("green");
  });
});
