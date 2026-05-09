"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  ResponsiveContainer,
} from "recharts";
import { apiClient } from "@/lib/api/client";

interface GFKPIs {
  role: "admin";
  currentMonth: { plan: number; ist: number; delta: number };
  monthlyRevenue: { month: string; plan: number; ist: number }[];
  offeneRechnungen: { count: number; volumeEur: number };
  offeneLNW: { count: number; volumeEur: number };
}

function fmtEur(n: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function GFDashboardCharts() {
  const [kpis, setKpis] = useState<GFKPIs | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<GFKPIs>("/api/v1/dashboards/care/kpis")
      .then(setKpis)
      .catch(() => setKpis(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <p className="text-slate-400">Laden…</p>
      </div>
    );
  }

  const delta = kpis?.currentMonth.delta ?? 0;

  return (
    <div className="space-y-6">
      {/* KPI Kacheln */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 mb-1">Umsatz Monat (Plan)</p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {fmtEur(kpis?.currentMonth.plan ?? 0)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 mb-1">Umsatz Monat (IST)</p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {fmtEur(kpis?.currentMonth.ist ?? 0)}
          </p>
          <p
            className={`text-xs mt-1 font-medium ${delta >= 0 ? "text-green-600" : "text-red-500"}`}
          >
            {delta >= 0 ? "▲" : "▼"} {fmtEur(Math.abs(delta))}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 mb-1">Offene Rechnungen</p>
          <p className="text-xl font-bold text-amber-600">
            {kpis?.offeneRechnungen.count ?? 0}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {fmtEur(kpis?.offeneRechnungen.volumeEur ?? 0)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 mb-1">Offene LNWs</p>
          <p className="text-xl font-bold text-amber-600">
            {kpis?.offeneLNW.count ?? 0}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {fmtEur(kpis?.offeneLNW.volumeEur ?? 0)}
          </p>
        </div>
      </div>

      {/* Doppel-Balken: Plan vs. IST */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
          Umsatz Plan vs. IST (Jahresverlauf)
        </h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart
            data={kpis?.monthlyRevenue ?? []}
            margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            />
            <Tooltip
              formatter={(v: number) => [fmtEur(v), ""]}
              labelStyle={{ fontWeight: "bold" }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="plan"
              name="Plan"
              fill="#94a3b8"
              radius={[3, 3, 0, 0]}
            />
            <Bar
              dataKey="ist"
              name="IST"
              fill="#3b82f6"
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sparkline: Jahresverlauf IST */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
          Umsatzverlauf IST
        </h2>
        <ResponsiveContainer width="100%" height={120}>
          <LineChart
            data={kpis?.monthlyRevenue?.filter((d) => d.ist > 0) ?? []}
            margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
          >
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis hide tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <Tooltip formatter={(v: number) => [fmtEur(v), "IST"]} />
            <Line
              type="monotone"
              dataKey="ist"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ r: 3, fill: "#3b82f6" }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
