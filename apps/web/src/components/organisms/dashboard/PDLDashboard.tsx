"use client";

import { apiClient } from "@/lib/api/client";
import type React from "react";
import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const EMPTY_CARD_STYLE: React.CSSProperties = {
  border: "1.5px dashed #d4d4d4",
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent, transparent 8px, rgba(0,0,0,0.015) 8px, rgba(0,0,0,0.015) 9px)",
};

interface PDLKPIs {
  role: "coordinator";
  tourStatus: {
    total: number;
    completed: number;
    inProgress: number;
    missed: number;
    ampel: "green" | "yellow" | "red";
  };
  dokuPercent: number;
  offeneLNW: number;
  verordnungen: { ablaufendIn30Tagen: number; zuErneuern: number };
  paragraph37: { faellig: number; geplant: number };
}

const AMPEL_COLORS = {
  green: {
    bg: "bg-green-100 dark:bg-green-950",
    border: "border-green-400",
    dot: "bg-green-500",
    label: "Alles läuft",
  },
  yellow: {
    bg: "bg-yellow-100 dark:bg-yellow-950",
    border: "border-yellow-400",
    dot: "bg-yellow-500",
    label: "Im Gange",
  },
  red: {
    bg: "bg-red-100 dark:bg-red-950",
    border: "border-red-400",
    dot: "bg-red-500",
    label: "Verspätungen",
  },
} as const;

export function PDLDashboard() {
  const [kpis, setKpis] = useState<PDLKPIs | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<PDLKPIs>("/api/v1/dashboards/care/kpis")
      .then(setKpis)
      .catch(() => setKpis(null))
      .finally(() => setLoading(false));
  }, []);

  const dokuData = kpis
    ? [
        { name: "Dokumentiert", value: kpis.dokuPercent, color: "var(--chart-series-1)" },
        { name: "Fehlend", value: 100 - kpis.dokuPercent, color: "var(--chart-grid)" },
      ]
    : [];

  const ampel = kpis ? AMPEL_COLORS[kpis.tourStatus.ampel] : AMPEL_COLORS.green;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50">PDL-Cockpit</h1>
          <a
            href="/dashboard/risiko-cockpit"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-brand-ink hover:text-brand-slate dark:text-brand-ink dark:hover:text-gray-300 hover:bg-brand-mist dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            Risiko-Cockpit
          </a>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Laden…</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-6">
          {/* Tour-Ampel Card */}
          <div className={`rounded-lg border p-5 shadow-sm ${ampel.bg} ${ampel.border}`}>
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-3 h-3 rounded-full ${ampel.dot}`} />
              <span className="font-semibold text-gray-900 dark:text-gray-50">
                Tourstatus heute — {ampel.label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                {
                  label: "Gesamt",
                  value: kpis?.tourStatus.total ?? 0,
                  hint: "Keine Touren für heute geplant",
                },
                {
                  label: "Fertig",
                  value: kpis?.tourStatus.completed ?? 0,
                  hint: "Noch keine Touren abgeschlossen",
                },
                {
                  label: "Aktiv",
                  value: kpis?.tourStatus.inProgress ?? 0,
                  hint: "Keine Touren aktiv",
                },
              ].map((item) => {
                const isEmpty = item.value === 0;
                return (
                  <div
                    key={item.label}
                    className={`rounded-lg p-5 shadow-sm text-center ${isEmpty ? "" : "bg-white border border-gray-200"}`}
                    style={isEmpty ? EMPTY_CARD_STYLE : undefined}
                  >
                    <p
                      className="text-[28px] font-bold mt-1.5 mb-0.5"
                      style={
                        isEmpty ? { color: "#d4d4d4" } : { color: "var(--brand-ink, #1e293b)" }
                      }
                    >
                      {isEmpty ? "—" : item.value}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                      {item.label}
                    </p>
                    {isEmpty && (
                      <p className="text-[11px] mt-1" style={{ color: "#a3a3a3" }}>
                        {item.hint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Doku-Quote + Offene LNWs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-ink" />
                Doku-Quote
              </h2>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dokuData}
                        cx="50%"
                        cy="50%"
                        innerRadius={32}
                        outerRadius={44}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {dokuData.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-3xl font-bold text-gray-900 dark:text-gray-50">
                  {kpis?.dokuPercent ?? 0}%
                </p>
              </div>
            </div>

            <div
              className={`rounded-lg p-5 shadow-sm ${(kpis?.offeneLNW ?? 0) === 0 ? "" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700"}`}
              style={(kpis?.offeneLNW ?? 0) === 0 ? EMPTY_CARD_STYLE : undefined}
            >
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                Offene LNWs
              </h2>
              {(kpis?.offeneLNW ?? 0) === 0 ? (
                <>
                  <p className="text-4xl font-bold" style={{ color: "#d4d4d4" }}>
                    —
                  </p>
                  <p className="text-[11px] mt-2" style={{ color: "#a3a3a3" }}>
                    Alle Dokumentationen abgeschlossen
                  </p>
                </>
              ) : (
                <>
                  <p className="text-4xl font-bold text-amber-600">{kpis?.offeneLNW ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-2">ausstehend</p>
                </>
              )}
            </div>
          </div>

          {/* Verordnungen Card */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-brand-ink" />
              Verordnungen
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-600 dark:text-gray-400">Ablaufend in 30 Tagen</span>
                <span className="font-semibold text-amber-600">
                  {kpis?.verordnungen.ablaufendIn30Tagen ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-600 dark:text-gray-400">Nachfassen erforderlich</span>
                <span className="font-semibold text-red-600">
                  {kpis?.verordnungen.zuErneuern ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* §37.3 Fälligkeit */}
          {(kpis?.paragraph37.faellig ?? 0) > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <span className="text-amber-500 text-lg shrink-0" aria-hidden>
                  ⚠
                </span>
                <div>
                  <p className="font-semibold text-amber-800 dark:text-amber-200">
                    §37.3 — {kpis?.paragraph37.faellig} fällig, {kpis?.paragraph37.geplant} geplant
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-0.5">
                    Beratungsbesuche müssen koordiniert werden
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
