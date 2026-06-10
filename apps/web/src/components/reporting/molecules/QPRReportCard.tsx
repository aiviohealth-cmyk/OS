"use client";

import type { QPRQuarter } from "@/lib/api/reporting";
import { reportingV2Client } from "@/lib/api/reporting";
import { TrendingDown, TrendingUp, Minus, Download, FileText } from "lucide-react";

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
      className={`bg-white dark:bg-gray-800 rounded-[8px] border p-5 ${
        isCurrent
          ? "border-[var(--brand-ink)] dark:border-[var(--brand-ink)] shadow-elev-1"
          : "border-[var(--gray-200)] dark:border-gray-700 shadow-elev-1"
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/40 flex items-center justify-center text-xl flex-shrink-0">
            📊
          </div>
          <div>
            <h3 className="font-semibold text-[var(--brand-ink)] dark:text-[var(--brand-ink)] text-sm">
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

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Umsatz
          </p>
          <p className="text-[32px] font-bold text-[var(--brand-ink)] dark:text-[var(--brand-ink)] mt-0.5 leading-[1.1]">
            {fmtEur(quarter.umsatzEur)}
          </p>
          {quarter.umsatzTrend && (
            <div className="flex items-center gap-1 mt-1">
              {quarter.umsatzTrend.direction === "up" && (
                <TrendingUp size={10} className="text-green-600" />
              )}
              {quarter.umsatzTrend.direction === "down" && (
                <TrendingDown size={10} className="text-red-600" />
              )}
              {quarter.umsatzTrend.direction === "neutral" && (
                <Minus size={10} className="text-gray-500" />
              )}
              <span
                className={`text-xs font-medium ${quarter.umsatzTrend.direction === "up" ? "text-green-600" : quarter.umsatzTrend.direction === "down" ? "text-red-600" : "text-gray-500"}`}
              >
                {quarter.umsatzTrend.direction === "up"
                  ? "+"
                  : quarter.umsatzTrend.direction === "down"
                    ? "−"
                    : ""}
                {quarter.umsatzTrend.value} % vs. Vormonat
              </span>
            </div>
          )}
          {quarter.umsatzSparkline && (
            <div className="w-16 h-6 mt-1" role="img" aria-label="Umsatz Trend">
              <svg
                viewBox={`0 0 ${quarter.umsatzSparkline.length * 10} 24`}
                className="w-full h-full"
              >
                <title>Umsatz Trend</title>
                <polyline
                  fill="none"
                  stroke="var(--brand-ink)"
                  strokeWidth="1"
                  points={quarter.umsatzSparkline
                    .map(
                      (d, i) =>
                        `${i * 10 + 5},${24 - ((d / Math.max(...quarter.umsatzSparkline!)) * 20 + 2)}`
                    )
                    .join(" ")}
                />
              </svg>
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Leistungen
          </p>
          <p className="text-[32px] font-bold text-[var(--brand-ink)] dark:text-[var(--brand-ink)] mt-0.5 leading-[1.1]">
            {quarter.leistungen.toLocaleString("de-DE")}
          </p>
          {quarter.leistungenTrend && (
            <div className="flex items-center gap-1 mt-1">
              {quarter.leistungenTrend.direction === "up" && (
                <TrendingUp size={10} className="text-green-600" />
              )}
              {quarter.leistungenTrend.direction === "down" && (
                <TrendingDown size={10} className="text-red-600" />
              )}
              {quarter.leistungenTrend.direction === "neutral" && (
                <Minus size={10} className="text-gray-500" />
              )}
              <span
                className={`text-xs font-medium ${quarter.leistungenTrend.direction === "up" ? "text-green-600" : quarter.leistungenTrend.direction === "down" ? "text-red-600" : "text-gray-500"}`}
              >
                {quarter.leistungenTrend.direction === "up"
                  ? "+"
                  : quarter.leistungenTrend.direction === "down"
                    ? "−"
                    : ""}
                {quarter.leistungenTrend.value} % vs. Vormonat
              </span>
            </div>
          )}
          {quarter.leistungenSparkline && (
            <div className="w-16 h-6 mt-1" role="img" aria-label="Leistungen Trend">
              <svg
                viewBox={`0 0 ${quarter.leistungenSparkline.length * 10} 24`}
                className="w-full h-full"
              >
                <title>Leistungen Trend</title>
                <polyline
                  fill="none"
                  stroke="var(--brand-ink)"
                  strokeWidth="1"
                  points={quarter.leistungenSparkline
                    .map(
                      (d, i) =>
                        `${i * 10 + 5},${24 - ((d / Math.max(...quarter.leistungenSparkline!)) * 20 + 2)}`
                    )
                    .join(" ")}
                />
              </svg>
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Auslastung
          </p>
          <p className="text-[32px] font-bold text-[var(--brand-ink)] dark:text-[var(--brand-ink)] mt-0.5 leading-[1.1]">
            {quarter.personalauslastungPct.toFixed(1)} %
          </p>
          {quarter.auslastungTrend && (
            <div className="flex items-center gap-1 mt-1">
              {quarter.auslastungTrend.direction === "up" && (
                <TrendingUp size={10} className="text-green-600" />
              )}
              {quarter.auslastungTrend.direction === "down" && (
                <TrendingDown size={10} className="text-red-600" />
              )}
              {quarter.auslastungTrend.direction === "neutral" && (
                <Minus size={10} className="text-gray-500" />
              )}
              <span
                className={`text-xs font-medium ${quarter.auslastungTrend.direction === "up" ? "text-green-600" : quarter.auslastungTrend.direction === "down" ? "text-red-600" : "text-gray-500"}`}
              >
                {quarter.auslastungTrend.direction === "up"
                  ? "+"
                  : quarter.auslastungTrend.direction === "down"
                    ? "−"
                    : ""}
                {quarter.auslastungTrend.value} % vs. Vormonat
              </span>
            </div>
          )}
          {quarter.auslastungSparkline && (
            <div className="w-16 h-6 mt-1" role="img" aria-label="Auslastung Trend">
              <svg
                viewBox={`0 0 ${quarter.auslastungSparkline.length * 10} 24`}
                className="w-full h-full"
              >
                <title>Auslastung Trend</title>
                <polyline
                  fill="none"
                  stroke="var(--brand-ink)"
                  strokeWidth="1"
                  points={quarter.auslastungSparkline
                    .map(
                      (d, i) =>
                        `${i * 10 + 5},${24 - ((d / Math.max(...quarter.auslastungSparkline!)) * 20 + 2)}`
                    )
                    .join(" ")}
                />
              </svg>
            </div>
          )}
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
            <span className="uppercase tracking-wider">Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="flex-1 py-2 px-3 text-xs font-medium rounded-[8px] border border-[var(--gray-200)] dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors inline-flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span className="uppercase tracking-wider">Export CSV</span>
          </button>
        </div>
      )}
    </div>
  );
}
