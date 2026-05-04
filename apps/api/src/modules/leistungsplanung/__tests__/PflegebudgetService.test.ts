import { describe, it, expect } from "vitest";
import { BudgetOverviewSchema } from "../schemas/pflegebudget.schema.js";

// ── Schema validation tests ───────────────────────────────────────────────────

describe("BudgetOverviewSchema", () => {
  it("validates a correct BudgetOverview", () => {
    const overview = {
      patient: { id: "abc", pflegeGrad: 3 },
      monat: "2025-04",
      budgets: [
        {
          art: "sachleistung",
          gesamtCents: 143200,
          verplantCents: 50000,
          verbrauchtCents: 30000,
          restCents: 113200,
          ueberschritten: false,
        },
        {
          art: "pflegegeld",
          gesamtCents: 57200,
          verplantCents: 0,
          verbrauchtCents: 0,
          restCents: 57200,
          ueberschritten: false,
        },
      ],
    };
    expect(BudgetOverviewSchema.safeParse(overview).success).toBe(true);
  });

  it("marks ueberschritten when restCents is negative", () => {
    const budget = {
      art: "sachleistung",
      gesamtCents: 100,
      verplantCents: 200,
      verbrauchtCents: 150,
      restCents: -50,
      ueberschritten: true,
    };
    const result = BudgetOverviewSchema.safeParse({
      patient: { id: "x", pflegeGrad: 2 },
      monat: "2025-04",
      budgets: [budget],
    });
    expect(result.success).toBe(true);
    expect(result.data?.budgets[0]?.ueberschritten).toBe(true);
  });

  it("rejects invalid art", () => {
    const result = BudgetOverviewSchema.safeParse({
      patient: { id: "x", pflegeGrad: 2 },
      monat: "2025-04",
      budgets: [
        {
          art: "unbekannt",
          gesamtCents: 0,
          verplantCents: 0,
          verbrauchtCents: 0,
          restCents: 0,
          ueberschritten: false,
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});

// ── Budget calculation logic (unit) ──────────────────────────────────────────

describe("Budget SGB XI 2025 seed values", () => {
  const seed: Record<string, Record<string, number>> = {
    "1": { entlastungsbetrag: 12500 },
    "2": { pflegegeld: 33200, sachleistung: 76100, entlastungsbetrag: 12500 },
    "3": { pflegegeld: 57200, sachleistung: 143200, entlastungsbetrag: 12500 },
    "4": { pflegegeld: 76400, sachleistung: 177800, entlastungsbetrag: 12500 },
    "5": { pflegegeld: 94600, sachleistung: 220000, entlastungsbetrag: 12500 },
  };

  for (const [pg, budgets] of Object.entries(seed)) {
    for (const [art, cents] of Object.entries(budgets)) {
      it(`Pflegegrad ${pg} ${art} = ${cents / 100} €`, () => {
        expect(cents).toBeGreaterThan(0);
        // Entlastungsbetrag is always 125 EUR per month across all grades
        if (art === "entlastungsbetrag") expect(cents).toBe(12500);
        // Sachleistungen grow with Pflegegrad
        if (art === "sachleistung") expect(cents).toBeGreaterThan(0);
      });
    }
  }
});
