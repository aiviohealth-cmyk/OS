import {
  type TenantId,
  createTenantDb,
  patientBudgetConfig,
  patientBudgetLedger,
  eq,
  and,
  lte,
  or,
  isNull,
  gte,
  sql,
} from "@aivio/db";

export interface BudgetSnapshot {
  pflegegrad: number;
  sgbXi36: { max: number; used: number; remaining: number };
  sgbXi45b: { monthly: number; used: number; remaining: number };
  privateCopay: number;
}

export function allocateVisitBudget(
  visitValueEuros: number,
  snapshot: { sgbXi36Remaining: number; sgbXi45bRemaining: number }
): { sgbXi36: number; sgbXi45b: number; private: number } {
  const from36 = Math.min(visitValueEuros, snapshot.sgbXi36Remaining);
  const after36 = visitValueEuros - from36;
  const from45b = Math.min(after36, snapshot.sgbXi45bRemaining);
  return {
    sgbXi36: from36,
    sgbXi45b: from45b,
    private: after36 - from45b,
  };
}

export class BudgetService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async getBudgetSnapshot(patientId: string, year: number, month: number): Promise<BudgetSnapshot> {
    const db = await createTenantDb(this.tenantId);
    const targetDate = `${year}-${String(month).padStart(2, "0")}-01`;

    // Load patient budget config valid for the given year/month
    // Use date range check: config.validFrom <= targetDate AND (config.validUntil is null OR config.validUntil >= targetDate)
    const config = await db.query.patientBudgetConfig.findFirst({
      where: and(
        eq(patientBudgetConfig.patientId, patientId),
        lte(patientBudgetConfig.validFrom, targetDate),
        or(isNull(patientBudgetConfig.validUntil), gte(patientBudgetConfig.validUntil, targetDate))
      ),
    });

    if (!config) {
      // No config found - return empty snapshot
      return {
        pflegegrad: 0,
        sgbXi36: { max: 0, used: 0, remaining: 0 },
        sgbXi45b: { monthly: 0, used: 0, remaining: 0 },
        privateCopay: 0,
      };
    }

    // Load usage from ledger for §36 and §45b
    const ledgerEntries = await db.query.patientBudgetLedger.findMany({
      where: and(
        eq(patientBudgetLedger.patientId, patientId),
        eq(patientBudgetLedger.budgetYear, year),
        eq(patientBudgetLedger.budgetMonth, month)
      ),
    });

    // Aggregate used amounts by budget type
    let sgbXi36Used = 0;
    let sgbXi45bUsed = 0;
    let privateCopay = 0;

    for (const entry of ledgerEntries) {
      const amount = Number.parseFloat(entry.amount);
      if (entry.budgetType === "sgb_xi_36") {
        sgbXi36Used += amount;
      } else if (entry.budgetType === "sgb_xi_45b") {
        sgbXi45bUsed += amount;
      } else if (entry.budgetType === "private") {
        privateCopay += amount;
      }
    }

    const sachleistungMax = Number.parseFloat(config.sachleistungMonthlyMax) || 0;
    const entlastungsbetrag = Number.parseFloat(config.entlastungsbetragMonthly) || 0;

    return {
      pflegegrad: config.pflegegrad,
      sgbXi36: {
        max: sachleistungMax,
        used: sgbXi36Used,
        remaining: Math.max(0, sachleistungMax - sgbXi36Used),
      },
      sgbXi45b: {
        monthly: entlastungsbetrag,
        used: sgbXi45bUsed,
        remaining: Math.max(0, entlastungsbetrag - sgbXi45bUsed),
      },
      privateCopay,
    };
  }
}
