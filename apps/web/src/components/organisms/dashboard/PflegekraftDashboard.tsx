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
        {
          name: "Gearbeitet",
          value: kpis.zeitkonto.workedMinutes,
          color: "#3b82f6",
        },
        {
          name: "Übrig",
          value: Math.max(0, kpis.zeitkonto.plannedMinutes - kpis.zeitkonto.workedMinutes),
          color: "#e2e8f0",
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
            Mein Dashboard
          </h1>
          {kpis?.patients?.map((patient) => (
            <ReassessmentBadge key={patient.id} patientId={patient.id} />
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-400">Laden…</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-4">
          {/* Touren-Woche Badges */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                {kpis?.touren.total ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Touren Woche</p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{kpis?.touren.completed ?? 0}</p>
              <p className="text-xs text-slate-500 mt-1">Abgeschlossen</p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{kpis?.touren.pending ?? 0}</p>
              <p className="text-xs text-slate-500 mt-1">Ausstehend</p>
            </div>
          </div>

          {/* Zeitkonto Donut */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-4">
              Zeitkonto
            </h2>
            <div className="flex items-center gap-6">
              <div className="w-32 h-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={zeitkontoData}
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {zeitkontoData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => [`${Math.floor(v / 60)}h ${v % 60}min`, ""]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-8">
                  <span className="text-slate-500">Soll</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-50">
                    {Math.floor((kpis?.zeitkonto.plannedMinutes ?? 0) / 60)}h
                  </span>
                </div>
                <div className="flex justify-between gap-8">
                  <span className="text-slate-500">Ist</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-50">
                    {Math.floor((kpis?.zeitkonto.workedMinutes ?? 0) / 60)}h
                  </span>
                </div>
                <div className="flex justify-between gap-8">
                  <span className="text-slate-500">Delta</span>
                  <span
                    className={`font-semibold ${
                      (kpis?.zeitkonto.deltaMinutes ?? 0) >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {fmtMinutes(kpis?.zeitkonto.deltaMinutes ?? 0)}
                  </span>
                </div>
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
