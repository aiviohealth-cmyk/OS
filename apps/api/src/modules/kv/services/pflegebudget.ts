// @ts-nocheck
import { db } from "@aivio/db";
import {
  patients,
  leistungsplanungen,
  leistungsplanungPositionen,
  leistungsnachweise,
  leistungsnachweisItems,
} from "@aivio/db";
import { eq, and, isNull, gte, lte, sql } from "@aivio/db";

// SGB XI §36 Sachleistungsbeträge (2024, in Cent/Monat)
// Source: § 36 Abs. 3 SGB XI i.d.F. vom 1. Januar 2024
const SGB_XI_36_MONTHLY_CENTS: Record<string, number> = {
  pg0: 0,
  pg1: 0, // PG1 erhält keine reguläre Sachleistung
  pg2: 76100, // 761 EUR
  pg3: 143200, // 1.432 EUR
  pg4: 177800, // 1.778 EUR
  pg5: 220000, // 2.200 EUR
};

// SGB XI §37 Pflegegeld (2024, in Cent/Monat)
const SGB_XI_37_MONTHLY_CENTS: Record<string, number> = {
  pg0: 0,
  pg1: 0,
  pg2: 33200, // 332 EUR
  pg3: 57300, // 573 EUR
  pg4: 76500, // 765 EUR
  pg5: 94700, // 947 EUR
};

// SGB XI §39 Verhinderungspflege (2024, in Cent/Jahr)
// Additional up to 50% of §42 Kurzzeitpflege possible (806 EUR)
const SGB_XI_39_ANNUAL_CENTS: Record<string, number> = {
  pg0: 0,
  pg1: 0,
  pg2: 161200, // 1.612 EUR (base)
  pg3: 161200,
  pg4: 161200,
  pg5: 161200,
};

// SGB XI §45b Entlastungsbetrag (2024, in Cent/Monat)
const SGB_XI_45B_MONTHLY_CENTS: Record<string, number> = {
  pg0: 0,
  pg1: 12500, // 125 EUR
  pg2: 12500,
  pg3: 12500,
  pg4: 12500,
  pg5: 12500,
};

export type BudgetType = "sgb_xi_36" | "sgb_xi_37" | "sgb_xi_39" | "sgb_xi_45b";

export type BudgetPosition = {
  type: BudgetType;
  label: string;
  period: "monthly" | "annual";
  budgetCents: number;
  plannedCents: number; // from active Leistungsplanungen
  usedCents: number; // from billed Leistungsnachweise
  remainingCents: number;
  overBudget: boolean;
};

export type PflegebudgetSummary = {
  patientId: string;
  pflegeGrad: string;
  year: number;
  month: number;
  budgets: BudgetPosition[];
  totalPlannedCents: number;
  totalBudgetCents: number;
  overBudget: boolean;
};

export class PflegebudgetService {
  constructor(private tenantId: string) {}

  async getForPatient(
    patientId: string,
    year: number,
    month: number,
  ): Promise<PflegebudgetSummary> {
    const [patient] = await db
      .select({ id: patients.id, pflegeGrad: patients.pflegeGrad })
      .from(patients)
      .where(
        and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
      );

    if (!patient) throw new Error("Patient nicht gefunden");

    const pg = patient.pflegeGrad;

    // Monthly planned cost from active (freigegeben) Leistungsplanungen
    const plannedMonthly = await this.calcPlannedMonthlyCents(patientId);

    // Used in this month from billed Leistungsnachweise
    const usedMonthly = await this.calcUsedMonthlyCents(patientId, year, month);

    const usedAnnual = await this.calcUsedAnnualCents(patientId, year);

    const budgets: BudgetPosition[] = [
      this.buildBudget(
        "sgb_xi_36",
        "§36 SGB XI – Pflegesachleistungen",
        "monthly",
        SGB_XI_36_MONTHLY_CENTS[pg] ?? 0,
        plannedMonthly,
        usedMonthly,
      ),
      this.buildBudget(
        "sgb_xi_37",
        "§37 SGB XI – Pflegegeld",
        "monthly",
        SGB_XI_37_MONTHLY_CENTS[pg] ?? 0,
        0, // Pflegegeld is not planned via Leistungsplanung
        0,
      ),
      this.buildBudget(
        "sgb_xi_39",
        "§39 SGB XI – Verhinderungspflege",
        "annual",
        SGB_XI_39_ANNUAL_CENTS[pg] ?? 0,
        0,
        usedAnnual,
      ),
      this.buildBudget(
        "sgb_xi_45b",
        "§45b SGB XI – Entlastungsbetrag",
        "monthly",
        SGB_XI_45B_MONTHLY_CENTS[pg] ?? 0,
        0,
        0,
      ),
    ];

    const totalPlannedCents = plannedMonthly;
    const totalBudgetCents = SGB_XI_36_MONTHLY_CENTS[pg] ?? 0;

    return {
      patientId,
      pflegeGrad: pg,
      year,
      month,
      budgets,
      totalPlannedCents,
      totalBudgetCents,
      overBudget: totalPlannedCents > totalBudgetCents,
    };
  }

  // Check if a new Leistungsplanung would exceed the §36 budget
  async checkBudget(
    patientId: string,
    additionalMonthlyCents: number,
  ): Promise<{
    withinBudget: boolean;
    remainingCents: number;
    pgBudgetCents: number;
  }> {
    const [patient] = await db
      .select({ pflegeGrad: patients.pflegeGrad })
      .from(patients)
      .where(
        and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
      );

    if (!patient) throw new Error("Patient nicht gefunden");

    const pgBudgetCents = SGB_XI_36_MONTHLY_CENTS[patient.pflegeGrad] ?? 0;
    const plannedCents = await this.calcPlannedMonthlyCents(patientId);
    const remainingCents =
      pgBudgetCents - plannedCents - additionalMonthlyCents;

    return {
      withinBudget: remainingCents >= 0,
      remainingCents,
      pgBudgetCents,
    };
  }

  private buildBudget(
    type: BudgetType,
    label: string,
    period: "monthly" | "annual",
    budgetCents: number,
    plannedCents: number,
    usedCents: number,
  ): BudgetPosition {
    const remainingCents = budgetCents - plannedCents - usedCents;
    return {
      type,
      label,
      period,
      budgetCents,
      plannedCents,
      usedCents,
      remainingCents,
      overBudget: remainingCents < 0,
    };
  }

  // Sum monthly cost from freigegeben Leistungsplanungen
  private async calcPlannedMonthlyCents(patientId: string): Promise<number> {
    const activePlanungen = await db
      .select({ id: leistungsplanungen.id })
      .from(leistungsplanungen)
      .where(
        and(
          eq(leistungsplanungen.tenantId, this.tenantId),
          eq(leistungsplanungen.patientId, patientId),
          eq(leistungsplanungen.status, "freigegeben"),
          isNull(leistungsplanungen.deletedAt),
        ),
      );

    if (activePlanungen.length === 0) return 0;

    const planungIds = activePlanungen.map((p) => p.id);

    const result = await db
      .select({
        total: sql<number>`COALESCE(SUM("price_cents" * "units_per_period"), 0)`,
      })
      .from(leistungsplanungPositionen)
      .where(
        and(
          eq(leistungsplanungPositionen.tenantId, this.tenantId),
          sql`"leistungsplanung_id" = ANY(${sql.raw(`ARRAY['${planungIds.join("','")}']::text[]`)})`,
        ),
      );

    return Number(result[0]?.total ?? 0);
  }

  // Sum used cents from billed Leistungsnachweise for a specific month
  private async calcUsedMonthlyCents(
    patientId: string,
    year: number,
    month: number,
  ): Promise<number> {
    // leistungsnachweise are linked to patients via tours/visits
    // For now return 0 — full billing integration is in a follow-up
    return 0;
  }

  // Sum used cents from billed Leistungsnachweise for the whole year (for §39)
  private async calcUsedAnnualCents(
    patientId: string,
    year: number,
  ): Promise<number> {
    return 0;
  }

  // Static budget lookup for a Pflegegrad (for display in UI)
  static getBudgetLimits(pflegeGrad: string): {
    sgb36Monthly: number;
    sgb37Monthly: number;
    sgb39Annual: number;
    sgb45bMonthly: number;
  } {
    return {
      sgb36Monthly: SGB_XI_36_MONTHLY_CENTS[pflegeGrad] ?? 0,
      sgb37Monthly: SGB_XI_37_MONTHLY_CENTS[pflegeGrad] ?? 0,
      sgb39Annual: SGB_XI_39_ANNUAL_CENTS[pflegeGrad] ?? 0,
      sgb45bMonthly: SGB_XI_45B_MONTHLY_CENTS[pflegeGrad] ?? 0,
    };
  }
}
