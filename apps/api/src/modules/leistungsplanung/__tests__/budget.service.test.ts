import { describe, it, expect } from "vitest";
import { allocateVisitBudget } from "../services/budget.service.js";

describe("allocateVisitBudget", () => {
  it("should allocate from §36 budget first", () => {
    const result = allocateVisitBudget(500, {
      sgbXi36Remaining: 761,
      sgbXi45bRemaining: 125,
    });
    expect(result.sgbXi36).toBe(500);
    expect(result.sgbXi45b).toBe(0);
    expect(result.private).toBe(0);
  });

  it("should allocate from §45b after §36 is exhausted", () => {
    const result = allocateVisitBudget(900, {
      sgbXi36Remaining: 761,
      sgbXi45bRemaining: 125,
    });
    expect(result.sgbXi36).toBe(761);
    expect(result.sgbXi45b).toBe(125);
    expect(result.private).toBe(14); // 900 - 761 - 125 = 14
  });

  it("should handle PG2 with §36 budget fully utilized (761€)", () => {
    const remaining = { sgbXi36Remaining: 0, sgbXi45bRemaining: 125 };
    const result = allocateVisitBudget(100, remaining);
    expect(result.sgbXi36).toBe(0);
    expect(result.sgbXi45b).toBe(100);
    expect(result.private).toBe(0);
  });

  it("should handle PG5 with §36 (2200€) + §45b combination", () => {
    const remaining = { sgbXi36Remaining: 2200, sgbXi45bRemaining: 125 };
    const result = allocateVisitBudget(500, remaining);
    expect(result.sgbXi36).toBe(500);
    expect(result.sgbXi45b).toBe(0);
    expect(result.private).toBe(0);
  });

  it("should create private copay when exceeding §36+§45b", () => {
    const remaining = { sgbXi36Remaining: 100, sgbXi45bRemaining: 50 };
    const result = allocateVisitBudget(200, remaining);
    expect(result.sgbXi36).toBe(100);
    expect(result.sgbXi45b).toBe(50);
    expect(result.private).toBe(50); // 200 - 100 - 50 = 50
  });

  it("should handle PG1 with no §36 budget (everything private)", () => {
    const remaining = { sgbXi36Remaining: 0, sgbXi45bRemaining: 125 };
    const result = allocateVisitBudget(100, remaining);
    expect(result.sgbXi36).toBe(0);
    expect(result.sgbXi45b).toBe(100);
    expect(result.private).toBe(0);
  });

  it("should handle zero visit value", () => {
    const result = allocateVisitBudget(0, {
      sgbXi36Remaining: 761,
      sgbXi45bRemaining: 125,
    });
    expect(result.sgbXi36).toBe(0);
    expect(result.sgbXi45b).toBe(0);
    expect(result.private).toBe(0);
  });

  it("should handle when both budgets are exhausted", () => {
    const remaining = { sgbXi36Remaining: 0, sgbXi45bRemaining: 0 };
    const result = allocateVisitBudget(100, remaining);
    expect(result.sgbXi36).toBe(0);
    expect(result.sgbXi45b).toBe(0);
    expect(result.private).toBe(100);
  });
});
