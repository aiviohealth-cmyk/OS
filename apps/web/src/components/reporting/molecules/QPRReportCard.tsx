"use client";

import type { QPRQuarter } from "@/lib/api/reporting";
import { reportingV2Client } from "@/lib/api/reporting";
import { BarChart3, Download, FileText } from "lucide-react";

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
    window.open(reportingV2Client.getQPRExportUrl(quarter.id, format), "_blank");
  }

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg border p-5 shadow-sm ${
        isCurrent
          ? "border-[var(--gray-300)] dark:border-gray-700 ring-1 ring-[var(--gray-200)] dark:ring-gray-800"
          : "border-[var(--gray-200)] dark:border-gray-700"
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/40 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="h-5 w-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              Quartalsbericht {quarter.label}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Umsatz · Leistungen · Personalauslastung</p>
          </div>
        </div>
        {isCurrent && (
          <span className="flex-shrink-0 text-xs font-semibold bg-[var(--status-live-bg)] text-[var(--status-live-text)] px-2 py-0.5 rounded-full border border-[var(--status-live-border)]">
            Laufend
          </span>
        )}
        {!isCurrent && quarter.status === "complete" && (
          <span className="flex-shrink-0 text-xs font-semibold bg-[var(--status-active-bg)] text-[var(--status-active-text)] px-2 py-0.5 rounded-full border border-[var(--status-active-border)]">
            Abgeschlossen
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em]">
            Umsatz
          </p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-1">
            {fmtEur(quarter.umsatzEur)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em]">
            Leistungen
          </p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-1">
            {quarter.leistungen.toLocaleString("de-DE")}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em]">
            Auslastung
          </p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-1">
            {quarter.personalauslastungPct.toFixed(1)} %
          </p>
        </div>
      </div>

      {quarter.status !== "upcoming" && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            className="flex-1 py-2 px-3 text-xs font-medium rounded-[8px] border border-[var(--gray-200)] dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors inline-flex items-center justify-center gap-2"
          >
            <FileText className="h-4 w-4" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="flex-1 py-2 px-3 text-xs font-medium rounded-[8px] border border-[var(--gray-200)] dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors inline-flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      )}
    </div>
  );
}
