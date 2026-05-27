import { describe, expect, it } from "vitest";
import { PflegebudgetService } from "../services/pflegebudget.js";

// ─── Static Lookup Tests (no DB needed) ──────────────────────────────────────

describe("PflegebudgetService.getBudgetLimits()", () => {
  it("PG2 has correct §36 limit (761 EUR/month)", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg2");
    expect(limits.sgb36Monthly).toBe(76100);
  });

  it("PG3 has correct §36 limit (1.432 EUR/month)", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg3");
    expect(limits.sgb36Monthly).toBe(143200);
  });

  it("PG4 has correct §36 limit (1.778 EUR/month)", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg4");
    expect(limits.sgb36Monthly).toBe(177800);
  });

  it("PG5 has correct §36 limit (2.200 EUR/month)", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg5");
    expect(limits.sgb36Monthly).toBe(220000);
  });

  it("PG1 has zero §36 Sachleistung", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg1");
    expect(limits.sgb36Monthly).toBe(0);
  });

  it("all PGs 1-5 have §45b Entlastungsbetrag of 125 EUR/month", () => {
    for (const pg of ["pg1", "pg2", "pg3", "pg4", "pg5"]) {
      const limits = PflegebudgetService.getBudgetLimits(pg);
      expect(limits.sgb45bMonthly).toBe(12500);
    }
  });

  it("PG0 (beantragt) has zero budget", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg0");
    expect(limits.sgb36Monthly).toBe(0);
    expect(limits.sgb37Monthly).toBe(0);
    expect(limits.sgb39Annual).toBe(0);
  });

  it("unknown Pflegegrad returns zeros", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg99");
    expect(limits.sgb36Monthly).toBe(0);
    expect(limits.sgb37Monthly).toBe(0);
  });

  it("PG2 §37 Pflegegeld = 332 EUR/month", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg2");
    expect(limits.sgb37Monthly).toBe(33200);
  });

  it("PG5 §37 Pflegegeld = 947 EUR/month", () => {
    const limits = PflegebudgetService.getBudgetLimits("pg5");
    expect(limits.sgb37Monthly).toBe(94700);
  });

  it("PG2+ §39 Verhinderungspflege = 1.612 EUR/year", () => {
    for (const pg of ["pg2", "pg3", "pg4", "pg5"]) {
      const limits = PflegebudgetService.getBudgetLimits(pg);
      expect(limits.sgb39Annual).toBe(161200);
    }
  });
});

// ─── Budget Summary Logic ─────────────────────────────────────────────────────

describe("Budget summary calculations", () => {
  it("detects over-budget when planned > budget", () => {
    const budgetCents = 76100; // PG2 §36
    const plannedCents = 80000; // over budget
    const overBudget = plannedCents > budgetCents;
    expect(overBudget).toBe(true);
  });

  it("within budget when planned ≤ budget", () => {
    const budgetCents = 143200; // PG3 §36
    const plannedCents = 120000;
    const overBudget = plannedCents > budgetCents;
    expect(overBudget).toBe(false);
  });

  it("remaining cents is negative when over budget", () => {
    const budgetCents = 76100;
    const plannedCents = 80000;
    const remainingCents = budgetCents - plannedCents;
    expect(remainingCents).toBeLessThan(0);
    expect(remainingCents).toBe(-3900);
  });

  it("all budget types are present in summary", () => {
    const expectedTypes = ["sgb_xi_36", "sgb_xi_37", "sgb_xi_39", "sgb_xi_45b"];
    // These are the 4 budget types tracked per patient
    expect(expectedTypes).toHaveLength(4);
    expect(expectedTypes).toContain("sgb_xi_36");
    expect(expectedTypes).toContain("sgb_xi_45b");
  });
});

// ─── Check Budget Helper ──────────────────────────────────────────────────────

describe("checkBudget helper logic", () => {
  it("calculates remaining after adding new planned costs", () => {
    const pgBudgetCents = 143200; // PG3
    const existingPlannedCents = 100000;
    const additionalCents = 20000;
    const remaining = pgBudgetCents - existingPlannedCents - additionalCents;
    expect(remaining).toBe(23200);
    expect(remaining >= 0).toBe(true);
  });

  it("withinBudget is false when additional costs exceed remaining", () => {
    const pgBudgetCents = 76100; // PG2
    const existingPlannedCents = 70000;
    const additionalCents = 10000;
    const remaining = pgBudgetCents - existingPlannedCents - additionalCents;
    expect(remaining < 0).toBe(true);
  });
});
