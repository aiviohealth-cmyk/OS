"use client";

import type React from "react";
import type { Pflegebudget } from "@/lib/api/leistungsplanung";
import { BudgetBar } from "./BudgetBar";
import { BudgetWarning } from "./BudgetWarning";

interface PflegebudgetWidgetProps {
  budget: Pflegebudget;
}

function formatMonat(iso: string): string {
  const [year, month] = iso.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
}

export const PflegebudgetWidget: React.FC<PflegebudgetWidgetProps> = ({
  budget,
}) => {
  const anyOverrun =
    budget.sachleistungen.ueberschritten ||
    budget.entlastungsbetrag.ueberschritten ||
    (budget.behandlungspflege?.ueberschritten ?? false);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div>
        <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
          Pflegebudgets · {formatMonat(budget.monat)} · PG {budget.pflegegrad}
        </h3>
      </div>

      <div className="space-y-3">
        <BudgetBar
          label="Sachleistungen (§36 SGB XI)"
          verplantCents={budget.sachleistungen.verplantCents}
          gesamtCents={budget.sachleistungen.gesamtCents}
        />
        <BudgetBar
          label="Pflegegeld (§37 SGB XI)"
          verplantCents={budget.pflegegeld.verplantCents}
          gesamtCents={budget.pflegegeld.gesamtCents}
        />
        <BudgetBar
          label="Entlastungsbetrag (§45b SGB XI)"
          verplantCents={budget.entlastungsbetrag.verplantCents}
          gesamtCents={budget.entlastungsbetrag.gesamtCents}
        />
        {budget.behandlungspflege && (
          <BudgetBar
            label="Behandlungspflege (SGB V)"
            verplantCents={budget.behandlungspflege.verplantCents}
            gesamtCents={budget.behandlungspflege.gesamtCents}
          />
        )}
      </div>

      {anyOverrun && (
        <div className="space-y-2 pt-1">
          {budget.sachleistungen.ueberschritten && (
            <BudgetWarning
              label="Sachleistungen"
              verplantCents={budget.sachleistungen.verplantCents}
              gesamtCents={budget.sachleistungen.gesamtCents}
            />
          )}
          {budget.entlastungsbetrag.ueberschritten && (
            <BudgetWarning
              label="Entlastungsbetrag"
              verplantCents={budget.entlastungsbetrag.verplantCents}
              gesamtCents={budget.entlastungsbetrag.gesamtCents}
            />
          )}
          {budget.behandlungspflege?.ueberschritten && (
            <BudgetWarning
              label="Behandlungspflege"
              verplantCents={budget.behandlungspflege.verplantCents}
              gesamtCents={budget.behandlungspflege.gesamtCents}
            />
          )}
        </div>
      )}
    </div>
  );
};

PflegebudgetWidget.displayName = "PflegebudgetWidget";
