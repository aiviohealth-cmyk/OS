"use client";

import type { RevenueChartEntry } from "@/lib/api/reporting";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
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
  data: RevenueChartEntry[];
  height?: number;
}

export function PlanISTBarChart({ data, height = 220 }: Props) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Plan vs. IST — Jahresverlauf
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="month" tick={{ fill: "var(--chart-axis)", fontSize: 11 }} />
          <YAxis
            domain={[0, "auto"]}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            width={36}
          />
          <Tooltip formatter={(v: number) => [fmtEur(v), ""]} labelStyle={{ fontWeight: "bold" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="ist" name="IST" fill="var(--chart-series-1)" radius={[3, 3, 0, 0]} />
          <Line
            type="monotone"
            dataKey="plan"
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
