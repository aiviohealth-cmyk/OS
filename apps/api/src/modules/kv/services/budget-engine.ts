const SGB_XI_36_BUDGET_CENTS: Record<number, number> = {
  1: 12500,
  2: 72400,
  3: 136300,
  4: 169300,
  5: 209500,
};

const SGB_XI_45B_BUDGET_CENTS = 12500; // per month, fixed allowance

export interface Position {
  lkId: string;
  frequenzTyp: "taeglich" | "3x_woechentlich" | "woechentlich" | "nach_bedarf";
  frequenzWert: number;
  priceCents: number;
}

export interface BudgetResult {
  totalCents: number;
  sgb36BudgetCents: number;
  sgb45bBudgetCents: number;
  eigenanteilCents: number;
  usedPercent: number;
  status: "ok" | "warning" | "exceeded";
}

function frequenzToMonthlyFactor(
  typ: Position["frequenzTyp"],
  wert: number,
): number {
  switch (typ) {
    case "taeglich":
      return 30;
    case "3x_woechentlich":
      return 13;
    case "woechentlich":
      return 4;
    case "nach_bedarf":
      return wert;
  }
}

export class BudgetEngine {
  calculateBudget(pflegegrad: number, positionen: Position[]): BudgetResult {
    const sgb36Budget = SGB_XI_36_BUDGET_CENTS[pflegegrad] ?? 0;
    const sgb45bBudget = SGB_XI_45B_BUDGET_CENTS;

    const totalCents = positionen.reduce((sum, pos) => {
      const monthly = frequenzToMonthlyFactor(
        pos.frequenzTyp,
        pos.frequenzWert,
      );
      return sum + pos.priceCents * monthly;
    }, 0);

    const eigenanteilCents = Math.max(
      0,
      totalCents - sgb36Budget - sgb45bBudget,
    );
    const usedPercent = sgb36Budget > 0 ? (totalCents / sgb36Budget) * 100 : 0;

    let status: BudgetResult["status"] = "ok";
    if (usedPercent >= 100) status = "exceeded";
    else if (usedPercent >= 90) status = "warning";

    return {
      totalCents,
      sgb36BudgetCents: sgb36Budget,
      sgb45bBudgetCents: sgb45bBudget,
      eigenanteilCents,
      usedPercent,
      status,
    };
  }
}
