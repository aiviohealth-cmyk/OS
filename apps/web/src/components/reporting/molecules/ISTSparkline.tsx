"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { RevenueChartEntry } from "@/lib/api/reporting";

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

export function ISTSparkline({ data, height = 110 }: Props) {
  const nonZero = data.filter((d) => d.ist > 0);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
        Umsatzverlauf IST
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={nonZero} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
          <YAxis hide tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip
            formatter={(v: number, name: string) => {
              if (name === "ist") return [fmtEur(v), "IST"];
              if (name === "avgPerClient") return [fmtEur(v), "Ø pro Klient"];
              if (name === "avgPerEmployee") return [fmtEur(v), "Ø pro MA"];
              return [fmtEur(v), ""];
            }}
          />
          <Line
            type="monotone"
            dataKey="ist"
            name="ist"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3, fill: "#3b82f6" }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="avgPerClient"
            name="avgPerClient"
            stroke="#f59e0b"
            strokeWidth={1.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="avgPerEmployee"
            name="avgPerEmployee"
            stroke="#10b981"
            strokeWidth={1.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
