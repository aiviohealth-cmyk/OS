"use client";

import React, { useState } from "react";
import { useRevenueForecast } from "@/hooks/useRevenueForecast.js";
import { reportingClient } from "@/lib/api/reporting.js";
import type { RevenueForecast, ServiceTypeRevenue, KostentraegerRevenue, OpenPosition, AusfallItem } from "@/lib/api/reporting.js";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_NAMES_DE = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

function formatPeriod(period: string): string {
  const parts = period.split("-");
  const year = parts[0] ?? "";
  const month = parts[1] ?? "01";
  return `${MONTH_NAMES_DE[parseInt(month, 10) - 1] ?? month} ${year}`;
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
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
}

function pct(a: number, b: number): string {
  if (b === 0) return "–";
  const ratio = ((a - b) / b) * 100;
  return `${ratio >= 0 ? "+" : ""}${ratio.toFixed(1)} %`;
}

function serviceTypeLabel(type: string): string {
  switch (type) {
    case "SGB_XI": return "SGB XI";
    case "SGB_V": return "SGB V";
    case "PRIVAT": return "Privat";
    default: return type;
  }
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
}

function KpiCard({ label, value, sub, trend, highlight }: KpiCardProps) {
  const trendIcon =
    trend === "up" ? "↑" : trend === "down" ? "↓" : null;
  const trendColor =
    trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-slate-500";

  return (
    <div
      className={`rounded-xl border p-4 flex flex-col gap-1 ${
        highlight
          ? "bg-primary-50 border-primary-200 dark:bg-primary-900/20 dark:border-primary-700"
          : "bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700"
      }`}
    >
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
        {label}
      </span>
      <span className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
        {value}
      </span>
      {sub && (
        <span className={`text-sm font-medium flex items-center gap-1 ${trendColor}`}>
          {trendIcon && <span>{trendIcon}</span>}
          {sub}
        </span>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        ))}
      </div>
      <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
      <div className="h-48 bg-slate-100 dark:bg-slate-800 rounded-xl" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab: Nach Leistungsart
// ─────────────────────────────────────────────────────────────────────────────

function TabLeistungsart({ rows }: { rows: ServiceTypeRevenue[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700">
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Leistungsart</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Ist</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Soll</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Forecast</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.type} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">{serviceTypeLabel(row.type)}</td>
              <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">{euroStr(row.istCents)}</td>
              <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">{euroStr(row.sollCents)}</td>
              <td className="py-3 px-4 text-right font-medium text-primary-700 dark:text-primary-400">{euroStr(row.forecastCents)}</td>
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
          <tr className="border-b border-slate-200 dark:border-slate-700">
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Kostenträger</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Ist</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Soll</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Forecast</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.ik} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td className="py-3 px-4">
                <div className="font-medium text-slate-800 dark:text-slate-200">{row.name}</div>
                <div className="text-xs text-slate-400">{row.ik}</div>
              </td>
              <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">{euroStr(row.istCents)}</td>
              <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">{euroStr(row.sollCents)}</td>
              <td className="py-3 px-4 text-right font-medium text-primary-700 dark:text-primary-400">{euroStr(row.forecastCents)}</td>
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
          <tr className="border-b border-slate-200 dark:border-slate-700">
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Patient</th>
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">LK</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Betrag</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Fällig seit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">{row.patientName}</td>
              <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{row.lk}</td>
              <td className="py-3 px-4 text-right font-medium text-slate-800 dark:text-slate-200">{euroStr(row.betragCents)}</td>
              <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-400">
                {new Date(row.faelligSince).toLocaleDateString("de-DE")}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-slate-400">Keine offenen Positionen</td>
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
          <tr className="border-b border-slate-200 dark:border-slate-700">
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Patient</th>
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Datum</th>
            <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Grund</th>
            <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">Umsatzverlust</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">{row.patientName}</td>
              <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                {new Date(row.datum).toLocaleDateString("de-DE")}
              </td>
              <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{row.grund}</td>
              <td className="py-3 px-4 text-right text-red-600 dark:text-red-400 font-medium">
                -{euroStr(row.umsatzverlustCents)}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-slate-400">Keine Ausfälle erfasst</td>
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

type Tab = "leistungsart" | "kostentraeger" | "offene" | "ausfall";

export function UmsatzvorschauScreen() {
  const [period, setPeriod] = useState(currentPeriod);
  const [activeTab, setActiveTab] = useState<Tab>("leistungsart");

  const { data: forecast, isLoading, isError } = useRevenueForecast(period);

  function handleExport(format: "csv" | "xlsx") {
    window.location.href = reportingClient.getExportUrl(period, format);
  }

  const trend = forecast
    ? forecast.forecastUmsatzCents >= forecast.sollUmsatzCents
      ? "up"
      : "down"
    : "neutral";

  const tabs: { id: Tab; label: string }[] = [
    { id: "leistungsart", label: "Nach Leistungsart" },
    { id: "kostentraeger", label: "Nach Kostenträger" },
    { id: "offene", label: "Offene Positionen" },
    { id: "ausfall", label: "Ausfallanalyse" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Umsatzvorschau</h1>

        {/* Period Selector */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPeriod(prevPeriod(period))}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors text-lg font-bold"
            aria-label="Vorheriger Monat"
          >
            ◀
          </button>
          <span className="flex-1 text-center text-base font-semibold text-slate-800 dark:text-slate-200">
            {formatPeriod(period)}
          </span>
          <button
            onClick={() => setPeriod(nextPeriod(period))}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors text-lg font-bold"
            aria-label="Nächster Monat"
          >
            ▶
          </button>
        </div>
      </div>

      {isLoading && <LoadingSkeleton />}

      {isError && (
        <div className="m-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          Daten konnten nicht geladen werden. Bitte versuche es erneut.
        </div>
      )}

      {forecast && (
        <>
          {/* KPI Cards */}
          <div className="px-4 pt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiCard
              label="Ist-Umsatz"
              value={euroStr(forecast.istUmsatzCents)}
              sub={pct(forecast.istUmsatzCents, forecast.sollUmsatzCents) + " vs. Soll"}
              trend={forecast.istUmsatzCents >= forecast.sollUmsatzCents ? "up" : "down"}
            />
            <KpiCard
              label="Soll-Umsatz"
              value={euroStr(forecast.sollUmsatzCents)}
            />
            <KpiCard
              label="Forecast"
              value={euroStr(forecast.forecastUmsatzCents)}
              sub={pct(forecast.forecastUmsatzCents, forecast.sollUmsatzCents) + " vs. Soll"}
              trend={trend}
              highlight
            />
            <KpiCard
              label="Offene Positionen"
              value={euroStr(forecast.offenePositionenCents)}
              sub={`${forecast.offenePositionenCount} Positionen`}
              trend="neutral"
            />
          </div>

          {/* Tabs */}
          <div className="px-4 pt-6">
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              {/* Tab Bar */}
              <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-700">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 -mb-px"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                    {tab.id === "offene" && forecast.offenePositionenCount > 0 && (
                      <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                        {forecast.offenePositionenCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="min-h-48">
                {activeTab === "leistungsart" && (
                  <TabLeistungsart rows={forecast.byServiceType} />
                )}
                {activeTab === "kostentraeger" && (
                  <TabKostentraeger rows={forecast.byKostentraeger} />
                )}
                {activeTab === "offene" && (
                  <TabOffenePositionen rows={forecast.openPositions} />
                )}
                {activeTab === "ausfall" && (
                  <TabAusfallanalyse rows={forecast.ausfallItems} />
                )}
              </div>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="px-4 pt-4 flex gap-3">
            <button
              onClick={() => handleExport("csv")}
              className="flex-1 sm:flex-none py-3 px-5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Export CSV
            </button>
            <button
              onClick={() => handleExport("xlsx")}
              className="flex-1 sm:flex-none py-3 px-5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Export XLSX
            </button>
          </div>
        </>
      )}
    </div>
  );
}
