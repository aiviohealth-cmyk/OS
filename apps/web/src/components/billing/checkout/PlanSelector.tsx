"use client";

import type { AvailablePlan } from "@/lib/api/subscription";
import { formatEUR } from "@/lib/api/subscription";

interface PlanSelectorProps {
  plans: AvailablePlan[];
  selectedPlanId: string | null;
  onSelect: (planId: string) => void;
}

export function PlanSelector({
  plans,
  selectedPlanId,
  onSelect,
}: PlanSelectorProps) {
  const monthly = plans.find((p) => p.interval === "monthly");
  const annual = plans.find((p) => p.interval === "annual");

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {[monthly, annual].filter(Boolean).map((plan) => {
        if (!plan) return null;
        const isSelected = plan.id === selectedPlanId;
        const monthlyEquiv =
          plan.interval === "annual"
            ? Math.round(plan.amountCents / 12)
            : plan.amountCents;

        return (
          <button
            key={plan.id}
            type="button"
            onClick={() => onSelect(plan.id)}
            className={`relative rounded-2xl border-2 p-4 text-left transition-all min-h-[120px] ${
              isSelected
                ? "border-blue-600 bg-blue-50 dark:bg-blue-950 dark:border-blue-400"
                : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            {plan.interval === "annual" && plan.annualSavingsPercent && (
              <span className="absolute top-3 right-3 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs font-semibold px-2 py-0.5">
                {plan.annualSavingsPercent}% sparen
              </span>
            )}

            <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">
              {plan.interval === "monthly" ? "Monatlich" : "Jährlich"}
            </p>

            <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {formatEUR(monthlyEquiv)}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                /Monat
              </span>
            </p>

            {plan.interval === "annual" && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {formatEUR(plan.amountCents)} jährlich
              </p>
            )}

            {isSelected && (
              <span className="absolute bottom-3 right-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-blue-600 dark:text-blue-400"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
