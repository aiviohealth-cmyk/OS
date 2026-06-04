"use client";

import { apiClient } from "@/lib/api/client";
import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ReassessmentBadge } from "@/components/pflegedoku/ReassessmentBadge";

interface CaregiverKPIs {
  role: "caregiver";
  touren: { total: number; completed: number; pending: number };
  zeitkonto: {
    plannedMinutes: number;
    workedMinutes: number;
    deltaMinutes: number;
  };
  dokuLuecken: { count: number; label: string };
  patients?: Array<{ id: string; name: string }>;
}

function fmtMinutes(min: number): string {
  const sign = min < 0 ? "-" : "+";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h ${m.toString().padStart(2, "0")}min`;
}

export function PflegekraftDashboard() {
  const [kpis, setKpis] = useState<CaregiverKPIs | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<CaregiverKPIs>("/api/v1/dashboards/care/kpis")
      .then(setKpis)
      .catch(() => setKpis(null))
      .finally(() => setLoading(false));
  }, []);

  const zeitkontoData = kpis
    ? [
        { name: "Gearbeitet", value: kpis.zeitkonto.workedMinutes, color: "var(--brand-ink)" },
        {
          name: "Übrig",
          value: Math.max(0, kpis.zeitkonto.plannedMinutes - kpis.zeitkonto.workedMinutes),
          color: "var(--gray-300)",
        },
      ]
    : [];

  const plannedHours = Math.floor((kpis?.zeitkonto.plannedMinutes ?? 0) / 60);
  const workedHours = Math.floor((kpis?.zeitkonto.workedMinutes ?? 0) / 60);
  const deltaMinutes = kpis?.zeitkonto.deltaMinutes ?? 0;

  return (
    <div className="min-h-screen bg-surface-warm-1 dark:bg-gray-950">
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50">Mein Dashboard</h1>
          {kpis?.patients?.map((patient) => (
            <ReassessmentBadge key={patient.id} patientId={patient.id} />
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Laden…</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-6">
          {/* KPI Cards Row - Touren Woche */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Touren Woche */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-[0.04em]">
                Touren Woche
              </p>
              <p className="text-[28px] font-bold text-gray-900 dark:text-gray-50 mt-1">
                {kpis?.touren.total ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Gesamte Touren</p>
            </div>
            {/* Abgeschlossen */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-[0.04em]">
                Abgeschlossen
              </p>
              <p className="text-[28px] font-bold text-green-600 mt-1">
                {kpis?.touren.completed ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Erledigte Touren</p>
            </div>
            {/* Ausstehend */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-[0.04em]">
                Ausstehend
              </p>
              <p className="text-[28px] font-bold text-brand-ink mt-1">
                {kpis?.touren.pending ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Noch zu erledigen</p>
            </div>
          </div>

          {/* Zeitkonto Card */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-50">Zeitkonto</h2>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-ink" />
                <span className="text-xs text-gray-500">{plannedHours}h geplant</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {/* Soll */}
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Soll</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-50">
                  {plannedHours}h
                </p>
              </div>
              {/* Ist */}
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Ist</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-50">{workedHours}h</p>
              </div>
              {/* Delta */}
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Delta</p>
                <p
                  className={`text-2xl font-bold ${
                    deltaMinutes >= 0 ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {fmtMinutes(deltaMinutes)}
                </p>
              </div>
            </div>
          </div>

          {/* Doku-Lücken Alert */}
          {(kpis?.dokuLuecken.count ?? 0) > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <span className="text-amber-500 text-lg shrink-0" aria-hidden>
                  ⚠
                </span>
                <div>
                  <p className="font-semibold text-amber-800 dark:text-amber-200">
                    {kpis?.dokuLuecken.count} Dokumentationslücken
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-0.5">
                    {kpis?.dokuLuecken.label}
                  </p>
                </div>
              </div>
            </div>
          )}

          {(kpis?.dokuLuecken.count ?? 0) === 0 && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <span className="text-green-500 text-lg" aria-hidden>
                  ✓
                </span>
                <p className="font-semibold text-green-800 dark:text-green-200">
                  Dokumentation vollständig
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
