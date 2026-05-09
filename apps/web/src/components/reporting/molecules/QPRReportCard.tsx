"use client";

import type { QPRQuarter } from "@/lib/api/reporting";
import { reportingV2Client } from "@/lib/api/reporting";

function fmtEur(n: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

interface Props {
  quarter: QPRQuarter;
  isCurrent?: boolean;
}

export function QPRReportCard({ quarter, isCurrent }: Props) {
  function handleExport(format: "pdf" | "csv") {
    window.open(
      reportingV2Client.getQPRExportUrl(quarter.id, format),
      "_blank",
    );
  }

  return (
    <div
      className={`bg-white dark:bg-slate-800 rounded-xl border p-5 ${
        isCurrent
          ? "border-blue-300 dark:border-blue-700 ring-1 ring-blue-200 dark:ring-blue-800"
          : "border-slate-200 dark:border-slate-700"
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/40 flex items-center justify-center text-xl flex-shrink-0">
            📊
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
              Quartalsbericht {quarter.label}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Umsatz · Leistungen · Personalauslastung
            </p>
          </div>
        </div>
        {isCurrent && (
          <span className="flex-shrink-0 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full">
            Laufend
          </span>
        )}
        {!isCurrent && quarter.status === "complete" && (
          <span className="flex-shrink-0 text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 px-2 py-0.5 rounded-full">
            Abgeschlossen
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Umsatz</p>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50 mt-0.5">
            {fmtEur(quarter.umsatzEur)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Leistungen
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50 mt-0.5">
            {quarter.leistungen.toLocaleString("de-DE")}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Auslastung
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50 mt-0.5">
            {quarter.personalauslastungPct.toFixed(1)} %
          </p>
        </div>
      </div>

      {quarter.status !== "upcoming" && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            className="flex-1 py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
          >
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="flex-1 py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
          >
            Export CSV
          </button>
        </div>
      )}
    </div>
  );
}
