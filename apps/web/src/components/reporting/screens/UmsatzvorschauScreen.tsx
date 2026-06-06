"use client";

import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { useRevenueForecast } from "@/hooks/useRevenueForecast";
import { reportingClient } from "@/lib/api/reporting";
import type {
  AusfallItem,
  KostentraegerRevenue,
  LeistungsartRevenue,
  OpenPosition,
  PflegegradRevenue,
  RevenueForecast,
} from "@/lib/api/reporting";
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { useState } from "react";
import styles from "./UmsatzvorschauScreen.module.css";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_NAMES_DE = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

function formatPeriod(period: string): string {
  const parts = period.split("-");
  const year = parts[0] ?? "";
  const month = parts[1] ?? "01";
  return `${MONTH_NAMES_DE[Number.parseInt(month, 10) - 1] ?? month} ${year}`;
}

function prevPeriod(period: string): string {
  const parts = period.split("-").map(Number);
  const year = parts[0] ?? new Date().getFullYear();
  const month = parts[1] ?? new Date().getMonth() + 1;
  if (month === 1) return `${year - 1}-12`;
  return `${year}-${String(month - 1).padStart(2, "0")}`;
}

function nextPeriod(period: string): string {
  const parts = period.split("-").map(Number);
  const year = parts[0] ?? new Date().getFullYear();
  const month = parts[1] ?? new Date().getMonth() + 1;
  if (month === 12) return `${year + 1}-01`;
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function euroStr(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function pct(a: number, b: number): string {
  if (b === 0) return "–";
  const ratio = ((a - b) / b) * 100;
  return `${ratio >= 0 ? "+" : ""}${ratio.toFixed(1)} %`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  trend?: "up" | "down" | "neutral";
  highlight?: boolean;
  className?: string;
}

function KpiCard({ label, value, sub, trend, highlight, className }: KpiCardProps) {
  const trendIcon = trend === "up" ? "↑" : trend === "down" ? "↓" : null;
  const trendColor =
    trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-gray-500";

  return (
    <div
      className={`rounded-lg border p-5 shadow-sm flex flex-col gap-1 ${
        highlight
          ? "bg-[var(--brand-mist)] border-[var(--gray-200)] dark:bg-[var(--brand-ink)]/10 dark:border-[var(--gray-600)]"
          : "bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700"
      } ${className ?? ""}`}
    >
      <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em]">
        {label}
      </span>
      <span className="text-[28px] font-bold text-gray-900 dark:text-white leading-tight mt-1">
        {value}
      </span>
      {sub && (
        <span className={`text-xs font-medium flex items-center gap-1 ${trendColor} mt-1`}>
          {trendIcon && <span>{trendIcon}</span>}
          {sub}
        </span>
      )}
    </div>
  );
}

function LoadingSkeleton({ showProgress }: { showProgress?: boolean }) {
  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders are static and never reordered
          <div key={i} className="skeleton-shimmer h-24 rounded-[8px]" />
        ))}
      </div>
      <div className="skeleton-shimmer h-10 rounded-[8px]" />
      <div className="skeleton-shimmer h-48 rounded-[8px]" />
      {showProgress && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Daten werden geladen…</span>
            <span>Bitte warten</span>
          </div>
          <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--brand-ink)] rounded-full" style={{ width: "60%" }} />
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Nach Leistungsart
// ─────────────────────────────────────────────────────────────────────────────

function TabLeistungsart({ rows }: { rows: LeistungsartRevenue[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Leistungsart
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Gesamt
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Leistungen
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.leistungsart}
              className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                {row.leistungsart}
              </td>
              <td className="py-3 px-4 text-right font-medium text-[var(--brand-ink)] dark:text-[var(--brand-mist)]">
                {euroStr(row.totalCents)}
              </td>
              <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                {row.recordCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Nach Kostenträger
// ─────────────────────────────────────────────────────────────────────────────

function TabKostentraeger({ rows }: { rows: KostentraegerRevenue[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Kostenträger
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Gesamt
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.kostentraegerIk}
              className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <td className="py-3 px-4">
                <div className="font-medium text-gray-800 dark:text-gray-200">
                  {row.kostentraegerName}
                </div>
                <div className="text-xs text-gray-400">{row.kostentraegerIk}</div>
              </td>
              <td className="py-3 px-4 text-right font-medium text-[var(--brand-ink)] dark:text-[var(--brand-mist)]">
                {euroStr(row.totalCents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Nach Pflegegrad
// ─────────────────────────────────────────────────────────────────────────────

function TabPflegegrad({ rows }: { rows: PflegegradRevenue[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Pflegegrad
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Gesamt
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Leistungen
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.pflegeGrad}
              className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                {row.pflegeGrad}
              </td>
              <td className="py-3 px-4 text-right font-medium text-[var(--brand-ink)] dark:text-[var(--brand-mist)]">
                {euroStr(row.totalCents)}
              </td>
              <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                {row.recordCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Offene Positionen
// ─────────────────────────────────────────────────────────────────────────────

function TabOffenePositionen({ rows }: { rows: OpenPosition[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Patient
            </th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Leistung
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Betrag
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Erbracht am
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.serviceRecordId}
              className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                {row.patientName}
              </td>
              <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                <div>{row.lkName}</div>
                <div className="text-xs text-gray-400">{row.lkNumber}</div>
              </td>
              <td className="py-3 px-4 text-right font-medium text-gray-800 dark:text-gray-200">
                {euroStr(row.totalCents)}
              </td>
              <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                {new Date(row.performedAt).toLocaleDateString("de-DE")}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-gray-400">
                Keine offenen Positionen
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Ausfallanalyse
// ─────────────────────────────────────────────────────────────────────────────

function TabAusfallanalyse({ rows }: { rows: AusfallItem[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Patient
            </th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Leistung
            </th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Datum
            </th>
            <th className="text-right py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
              Umsatzverlust
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.serviceRecordId}
              className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                {row.patientName}
              </td>
              <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{row.lkName}</td>
              <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                {new Date(row.performedAt).toLocaleDateString("de-DE")}
              </td>
              <td className="py-3 px-4 text-right text-red-600 dark:text-red-400 font-medium">
                -{euroStr(row.revenueLossCents)}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-gray-400">
                Keine Ausfälle erfasst
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────

type Tab = "leistungsart" | "kostentraeger" | "pflegegrad" | "offene" | "ausfall";

function renderForecast(
  forecast: RevenueForecast,
  activeTab: Tab,
  setActiveTab: (t: Tab) => void,
  handleExport: (f: "csv" | "xlsx") => void
) {
  const { summary, openPositions } = forecast;
  const openCount = openPositions.length;

  const forecastTrend: "up" | "down" = summary.forecastTotal >= summary.sollTotal ? "up" : "down";
  const istTrend: "up" | "down" = summary.istTotal >= summary.sollTotal ? "up" : "down";

  const tabs: { id: Tab; label: string }[] = [
    { id: "leistungsart", label: "Leistungsart" },
    { id: "kostentraeger", label: "Kostenträger" },
    { id: "pflegegrad", label: "Pflegegrad" },
    { id: "offene", label: "Offene Positionen" },
    { id: "ausfall", label: "Ausfallanalyse" },
  ];

  return (
    <>
      {/* KPI Cards */}
      <div
        className={`px-4 pt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 ${styles.kpiCard} ${styles.kpiCardDelay0}`}
      >
        <KpiCard
          label="Ist-Umsatz"
          value={euroStr(summary.istTotal)}
          sub={`${pct(summary.istTotal, summary.sollTotal)} vs. Soll`}
          trend={istTrend}
        />
        <KpiCard
          label="Soll-Umsatz"
          value={euroStr(summary.sollTotal)}
          className={`${styles.kpiCard} ${styles.kpiCardDelay1}`}
        />
        <KpiCard
          label="Forecast"
          value={euroStr(summary.forecastTotal)}
          sub={`${pct(summary.forecastTotal, summary.sollTotal)} vs. Soll`}
          trend={forecastTrend}
          highlight
          className={`${styles.kpiCard} ${styles.kpiCardDelay2}`}
        />
        <KpiCard
          label="Offene Positionen"
          value={euroStr(summary.openPositionsCents)}
          sub={`${openCount} ${openCount === 1 ? "Position" : "Positionen"}`}
          trend="neutral"
          className={`${styles.kpiCard} ${styles.kpiCardDelay3}`}
        />
      </div>

      {/* Tabs */}
      <div className="px-4 pt-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Tab Bar */}
          <div className="flex overflow-x-auto border-b border-gray-200 dark:border-gray-700">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 -mb-px"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
              >
                {tab.label}
                {tab.id === "offene" && openCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                    {openCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div key={activeTab} className={styles.tabContent}>
            {activeTab === "leistungsart" && <TabLeistungsart rows={forecast.byLeistungsart} />}
            {activeTab === "kostentraeger" && <TabKostentraeger rows={forecast.byKostentraeger} />}
            {activeTab === "pflegegrad" && <TabPflegegrad rows={forecast.byPflegegrad} />}
            {activeTab === "offene" && <TabOffenePositionen rows={forecast.openPositions} />}
            {activeTab === "ausfall" && <TabAusfallanalyse rows={forecast.ausfallAnalyse} />}
          </div>
        </div>
      </div>

      {/* Export Buttons */}
      <div className="px-4 pt-4 flex gap-3">
        <button
          type="button"
          onClick={() => handleExport("csv")}
          className="flex-1 sm:flex-none py-3 px-5 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors inline-flex items-center justify-center gap-2"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
        <button
          type="button"
          onClick={() => handleExport("xlsx")}
          className="flex-1 sm:flex-none py-3 px-5 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors inline-flex items-center justify-center gap-2"
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Export XLSX</span>
        </button>
      </div>
    </>
  );
}

export function UmsatzvorschauScreen() {
  const [period, setPeriod] = useState(currentPeriod);
  const [activeTab, setActiveTab] = useState<Tab>("leistungsart");

  const { data: forecast, isLoading, isError } = useRevenueForecast(period);
  const loadingTier = useDelayedLoading(isLoading);

  function handleExport(format: "csv" | "xlsx") {
    window.location.href = reportingClient.getExportUrl(period, format);
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Umsatzvorschau</h1>

        {/* Period Selector */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPeriod(prevPeriod(period))}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            aria-label="Vorheriger Monat"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="flex-1 text-center text-base font-semibold text-gray-800 dark:text-gray-200">
            {formatPeriod(period)}
          </span>
          <button
            type="button"
            onClick={() => setPeriod(nextPeriod(period))}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            aria-label="Nächster Monat"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {loadingTier === "spinner" && (
        <div className="flex justify-center py-8">
          <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" />
        </div>
      )}
      {loadingTier === "skeleton" && <LoadingSkeleton />}
      {loadingTier === "skeleton-progress" && <LoadingSkeleton showProgress />}

      {isError && (
        <div className="m-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          Daten konnten nicht geladen werden. Bitte versuche es erneut.
        </div>
      )}

      {forecast && renderForecast(forecast, activeTab, setActiveTab, handleExport)}
    </div>
  );
}
