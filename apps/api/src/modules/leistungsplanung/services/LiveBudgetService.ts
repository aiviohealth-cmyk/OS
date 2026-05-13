import { db, patients, unverplanteLeistungen, leistungsplanungPositionen } from "@aivio/db";
import { eq, and } from "@aivio/db";

// SGB XI §36 Sachleistungen 2024 (Cent/Monat)
const SGB_XI_36: Record<string, number> = {
  pg1: 0,
  pg2: 76100,
  pg3: 143200,
  pg4: 177800,
  pg5: 220000,
};
// SGB XI §45b Entlastungsbetrag 2024 (Cent/Monat)
const SGB_XI_45B: Record<string, number> = {
  pg1: 12500,
  pg2: 12500,
  pg3: 12500,
  pg4: 12500,
  pg5: 12500,
};
// SGB XI §37.3 Verhinderungspflege 2024 (Cent/Monat, Jahresmenge/12)
const SGB_XI_37_3_MONTHLY: Record<string, number> = {
  pg1: 0,
  pg2: 13433,
  pg3: 13433,
  pg4: 13433,
  pg5: 13433,
};

export type BudgetBreakdown = {
  sgb_xi_36: BudgetLine;
  sgb_xi_45b: BudgetLine;
  sgb_xi_37_3: BudgetLine;
  sgb_v: BudgetLine;
  privat: BudgetLine;
};

type BudgetLine = {
  labelDe: string;
  budgetCents: number;
  plannedCents: number;
  freeCents: number;
  exceeded: boolean;
};

export class LiveBudgetService {
  constructor(private readonly tenantId: string) {}

  async calculate(patientId: string, leistungsplanungId: string): Promise<BudgetBreakdown> {
    const [patient] = await db
      .select({ pflegeGrad: patients.pflegeGrad })
      .from(patients)
      .where(eq(patients.id, patientId))
      .limit(1);

    const pg = patient?.pflegeGrad?.toLowerCase() ?? "pg2";

    const pool = await db
      .select({
        basePriceCents: unverplanteLeistungen.basePriceCents,
        sgbType: unverplanteLeistungen.sgbType,
        budgetArt: unverplanteLeistungen.budgetArt,
      })
      .from(unverplanteLeistungen)
      .where(
        and(
          eq(unverplanteLeistungen.tenantId, this.tenantId),
          eq(unverplanteLeistungen.leistungsplanungId, leistungsplanungId)
        )
      );

    const planned = await db
      .select({
        priceCents: leistungsplanungPositionen.priceCents,
        frequency: leistungsplanungPositionen.frequency,
        unitsPerPeriod: leistungsplanungPositionen.unitsPerPeriod,
        unit: leistungsplanungPositionen.unit,
      })
      .from(leistungsplanungPositionen)
      .where(eq(leistungsplanungPositionen.leistungsplanungId, leistungsplanungId));

    const poolSumByBudgetArt = pool.reduce<Record<string, number>>((acc, item) => {
      const key = item.budgetArt ?? "sachleistung";
      acc[key] = (acc[key] ?? 0) + (item.basePriceCents ?? 0);
      return acc;
    }, {});

    const plannedSumByType = planned.reduce<Record<string, number>>((acc, pos) => {
      const monthlyCents = this.#toMonthlyCents(pos.priceCents, pos.frequency, pos.unitsPerPeriod);
      acc["sachleistung"] = (acc["sachleistung"] ?? 0) + monthlyCents;
      return acc;
    }, {});

    const make = (labelDe: string, budgetCents: number, plannedCents: number): BudgetLine => ({
      labelDe,
      budgetCents,
      plannedCents,
      freeCents: budgetCents - plannedCents,
      exceeded: plannedCents > budgetCents,
    });

    const sachleistungBudget = SGB_XI_36[pg] ?? SGB_XI_36["pg2"];
    const sachleistungPlanned =
      (poolSumByBudgetArt["sachleistung"] ?? 0) + (plannedSumByType["sachleistung"] ?? 0);

    return {
      sgb_xi_36: make("§36 SGB XI Sachleistung", sachleistungBudget, sachleistungPlanned),
      sgb_xi_45b: make(
        "§45b SGB XI Entlastungsbetrag",
        SGB_XI_45B[pg] ?? SGB_XI_45B["pg2"],
        poolSumByBudgetArt["entlastungsbetrag"] ?? 0
      ),
      sgb_xi_37_3: make(
        "§37.3 SGB XI Verhinderungspflege",
        SGB_XI_37_3_MONTHLY[pg] ?? SGB_XI_37_3_MONTHLY["pg2"],
        poolSumByBudgetArt["verhinderungspflege"] ?? 0
      ),
      sgb_v: make("SGB V Behandlungspflege", 0, poolSumByBudgetArt["behandlungspflege"] ?? 0),
      privat: make("Privatleistungen", 0, poolSumByBudgetArt["privat"] ?? 0),
    };
  }

  #toMonthlyCents(priceCents: number, frequency: string, unitsPerPeriod: number): number {
    if (frequency === "daily") return priceCents * unitsPerPeriod * 30;
    if (frequency === "weekly") return priceCents * unitsPerPeriod * 4;
    return priceCents * unitsPerPeriod;
  }
}
