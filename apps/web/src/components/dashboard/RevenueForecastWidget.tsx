"use client";

import React from "react";
import Link from "next/link";
import { useRevenueForecast } from "@/hooks/useRevenueForecast";

function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function euroStr(cents: number): string {
<<<<<<< HEAD
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
=======
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
>>>>>>> develop
}

function pctDiff(a: number, b: number): { value: string; positive: boolean } {
  if (b === 0) return { value: "–", positive: true };
  const ratio = ((a - b) / b) * 100;
  return {
    value: `${ratio >= 0 ? "+" : ""}${ratio.toFixed(1)} %`,
    positive: ratio >= 0,
  };
}

export function RevenueForecastWidget() {
  const period = currentPeriod();
  const { data: forecast, isLoading } = useRevenueForecast(period);

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 animate-pulse">
        <div className="h-4 w-32 bg-slate-100 dark:bg-slate-700 rounded mb-3" />
        <div className="h-8 w-40 bg-slate-100 dark:bg-slate-700 rounded mb-2" />
        <div className="h-4 w-24 bg-slate-100 dark:bg-slate-700 rounded" />
      </div>
    );
  }

  if (!forecast) return null;

  const { summary, openPositions } = forecast;
  const openCount = openPositions.length;

  const forecastDiff = pctDiff(summary.forecastTotal, summary.sollTotal);
  const istDiff = pctDiff(summary.istTotal, summary.sollTotal);

  return (
    <Link
      href="/reporting/umsatzvorschau"
      className="block bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors"
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
          Umsatzvorschau
        </span>
        <span className="text-slate-300 dark:text-slate-500 text-sm">→</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Ist */}
        <div>
          <div className="text-xs text-slate-400 mb-0.5">Ist (lfd. Monat)</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
            {euroStr(summary.istTotal)}
          </div>
          <div
            className={`text-xs font-medium mt-0.5 flex items-center gap-0.5 ${
              istDiff.positive
                ? "text-green-600 dark:text-green-400"
                : "text-red-500 dark:text-red-400"
            }`}
          >
            <span>{istDiff.positive ? "↑" : "↓"}</span>
            <span>{istDiff.value} vs. Soll</span>
          </div>
        </div>

        {/* Forecast */}
        <div>
          <div className="text-xs text-slate-400 mb-0.5">Forecast</div>
          <div className="text-lg font-bold text-primary-700 dark:text-primary-400 leading-tight">
            {euroStr(summary.forecastTotal)}
          </div>
          <div
            className={`text-xs font-medium mt-0.5 flex items-center gap-0.5 ${
              forecastDiff.positive
                ? "text-green-600 dark:text-green-400"
                : "text-red-500 dark:text-red-400"
            }`}
          >
            <span>{forecastDiff.positive ? "↑" : "↓"}</span>
            <span>{forecastDiff.value} vs. Soll</span>
          </div>
        </div>
      </div>

      {openCount > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Offene Positionen</span>
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            {openCount} · {euroStr(summary.openPositionsCents)}
          </span>
        </div>
      )}
    </Link>
  );
}
