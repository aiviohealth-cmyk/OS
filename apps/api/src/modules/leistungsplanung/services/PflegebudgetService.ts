import {
  type TenantId,
  createTenantDb,
  patients,
  carePlans,
  carePlanItems,
  serviceRecords,
  leistungskomplexPreise,
  pflegebudgetConfig,
  eq,
  and,
  gte,
  lte,
  isNull,
  sql,
} from "@aivio/db";
import type { BudgetOverview } from "../schemas/pflegebudget.schema.js";

const PFLEGEGRAD_MAP: Record<string, number> = {
  pg1: 1,
  pg2: 2,
  pg3: 3,
  pg4: 4,
  pg5: 5,
};

export class PflegebudgetService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async getBudgetOverview(
    patientId: string,
    monat?: string,
  ): Promise<BudgetOverview> {
    const db = await createTenantDb(this.tenantId);

    const targetMonat = monat ?? this.currentMonat();
    const [monatStart, monatEnd] = this.monatRange(targetMonat);

    // Load patient
    const patient = await db.query.patients.findFirst({
      where: and(
        eq(patients.id, patientId),
        eq(patients.tenantId, this.tenantId),
      ),
    });
    if (!patient) throw new Error("PATIENT_NOT_FOUND");

    const pflegegrad = PFLEGEGRAD_MAP[patient.pflegeGrad] ?? 0;

    // Load budget config for this Pflegegrad
    const configs = await db.query.pflegebudgetConfig.findMany({
      where: and(
        eq(pflegebudgetConfig.pflegegrad, pflegegrad),
        lte(pflegebudgetConfig.gueltigAb, `${targetMonat}-01`),
      ),
    });

    // Pick the latest valid config per budget_art
    const latestConfig: Record<string, number> = {};
    for (const c of configs) {
      const current = latestConfig[c.budgetArt];
      if (
        !current ||
        c.gueltigAb > (latestConfig[`_date_${c.budgetArt}`] ?? "")
      ) {
        latestConfig[c.budgetArt] = c.betragCents;
        latestConfig[`_date_${c.budgetArt}`] = c.gueltigAb as any;
      }
    }

    // Load approved care plan items for "verplant" calculation
    const activePlan = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.patientId, patientId),
        eq(carePlans.tenantId, this.tenantId),
        eq(carePlans.lpStatus as any, "approved"),
      ),
    });

    let verplantCentsSachleistung = 0;
    if (activePlan) {
      const items = await db.query.carePlanItems.findMany({
        where: eq(carePlanItems.carePlanId, activePlan.id),
      });

      for (const item of items) {
        if (!item.leistungskomplexId) continue;
        // Get price for this LK (use patient's Kostenträger IK — simplified: use first available)
        const preis = await db.query.leistungskomplexPreise.findFirst({
          where: and(
            eq(leistungskomplexPreise.lkId, item.leistungskomplexId),
            isNull(leistungskomplexPreise.effectiveTo),
          ),
        });
        if (preis) {
          const frequenzWert = (item as any).frequenzWert ?? 1;
          verplantCentsSachleistung += preis.preiseCents * frequenzWert;
        }
      }
    }

    // Load service_records for "verbraucht" calculation (current month)
    const serviceRecs = await db.query.serviceRecords.findMany({
      where: and(
        eq(serviceRecords.patientId, patientId),
        eq(serviceRecords.tenantId, this.tenantId),
        gte(serviceRecords.performedAt, monatStart),
        lte(serviceRecords.performedAt, monatEnd),
      ),
    });

    let verbrauchtCentsSachleistung = 0;
    for (const rec of serviceRecs) {
      const preis = await db.query.leistungskomplexPreise.findFirst({
        where: and(
          eq(leistungskomplexPreise.lkId, rec.lkId),
          isNull(leistungskomplexPreise.effectiveTo),
        ),
      });
      if (preis) {
        verbrauchtCentsSachleistung += preis.preiseCents * rec.quantity;
      }
    }

    const behandlungspflegeBudget =
      (patient as any).behandlungspflegeBudgetCents ?? 0;

    const budgets: BudgetOverview["budgets"] = [];

    for (const art of [
      "pflegegeld",
      "sachleistung",
      "entlastungsbetrag",
    ] as const) {
      const gesamtCents = latestConfig[art] ?? 0;
      const verplant = art === "sachleistung" ? verplantCentsSachleistung : 0;
      const verbraucht =
        art === "sachleistung" ? verbrauchtCentsSachleistung : 0;
      const rest = gesamtCents - verbraucht;
      budgets.push({
        art,
        gesamtCents,
        verplantCents: verplant,
        verbrauchtCents: verbraucht,
        restCents: rest,
        ueberschritten: rest < 0,
      });
    }

    // Behandlungspflege (SGB V)
    if (behandlungspflegeBudget > 0) {
      budgets.push({
        art: "behandlungspflege",
        gesamtCents: behandlungspflegeBudget,
        verplantCents: 0,
        verbrauchtCents: 0,
        restCents: behandlungspflegeBudget,
        ueberschritten: false,
      });
    }

    return {
      patient: { id: patientId, pflegeGrad: pflegegrad },
      monat: targetMonat,
      budgets,
    };
  }

  private currentMonat(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }

  private monatRange(monat: string): [Date, Date] {
    const [year, month] = monat.split("-").map(Number) as [number, number];
    const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    return [start, end];
  }
}
