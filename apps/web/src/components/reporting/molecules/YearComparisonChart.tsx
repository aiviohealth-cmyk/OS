"use client";

import type { YearComparisonEntry } from "@/lib/api/reporting";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function fmtEur(n: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

interface Props {
  data: YearComparisonEntry[];
  height?: number;
}

export function YearComparisonChart({ data, height = 280 }: Props) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Plan vs. IST — Jahresvergleich
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="year" tick={{ fontSize: 11 }} />
          <YAxis
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            width={36}
          />
          <Tooltip formatter={(v: number) => [fmtEur(v), ""]} labelStyle={{ fontWeight: "bold" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="istEur" name="IST" fill="var(--chart-series-1)" radius={[3, 3, 0, 0]} />
          <Line
            type="monotone"
            dataKey="planEur"
            name="Plan"
            stroke="var(--chart-plan)"
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

interface AveragesChartProps {
  data: YearComparisonEntry[];
  height?: number;
}

export function YearAveragesChart({ data, height = 220 }: AveragesChartProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Durchschnittswerte — Jahresvergleich
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="year" tick={{ fontSize: 11 }} />
          <YAxis
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            width={36}
          />
          <Tooltip
            formatter={(v: number, name: string) => {
              if (name === "avgPerClientEur") return [fmtEur(v), "Ø pro Klient"];
              if (name === "avgPerEmployeeEur") return [fmtEur(v), "Ø pro MA"];
              return [fmtEur(v), ""];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="avgPerClientEur"
            name="avgPerClientEur"
            stroke="var(--chart-series-4)"
            strokeWidth={1.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="avgPerEmployeeEur"
            name="avgPerEmployeeEur"
            stroke="var(--chart-series-3)"
            strokeWidth={1.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
