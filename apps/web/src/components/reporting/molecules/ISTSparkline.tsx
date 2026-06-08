"use client";

import type { RevenueChartEntry } from "@/lib/api/reporting";
import {
  Area,
  AreaChart,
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
  data: RevenueChartEntry[];
  height?: number;
}

export function ISTSparkline({ data, height = 110 }: Props) {
  const nonZero = data.filter((d) => d.ist > 0);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Umsatzverlauf IST
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={nonZero} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
          <YAxis hide tickFormatter={(v) => `${Math.round(v / 1000)}k`} domain={[0, "auto"]} />
          <Tooltip
            formatter={(v: number, name: string) => {
              if (name === "ist") return [fmtEur(v), "IST"];
              if (name === "avgPerClient") return [fmtEur(v), "Ø pro Klient"];
              if (name === "avgPerEmployee") return [fmtEur(v), "Ø pro MA"];
              return [fmtEur(v), ""];
            }}
          />
          <Area
            type="monotone"
            dataKey="ist"
            name="ist"
            stroke="var(--brand-ink)"
            strokeWidth={2}
            fill="var(--brand-ink)"
            fillOpacity={0.1}
            dot={{ r: 3, fill: "var(--brand-ink)" }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="avgPerClient"
            name="avgPerClient"
            stroke="var(--color-warning)"
            strokeWidth={1.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="avgPerEmployee"
            name="avgPerEmployee"
            stroke="var(--color-success)"
            strokeWidth={1.5}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
