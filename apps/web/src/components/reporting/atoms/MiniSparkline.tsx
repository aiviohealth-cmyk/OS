"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Props {
  data?: { value: number }[];
  color?: string;
}

export function MiniSparkline({ data, color = "var(--brand-ink)" }: Props) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1}
          dot={false}
          activeDot={false}
        />
        <XAxis dataKey="index" hide />
        <YAxis hide />
        <Tooltip
          formatter={(value: number) => [
            new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value),
            "",
          ]}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
