"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { ReactNode } from "react";

interface TrendIndicator {
  value: number;
  direction: "up" | "down" | "neutral";
  label?: string;
}

interface Props {
  label: string;
  headline: string | ReactNode;
  trend?: TrendIndicator;
  sparkline?: {
    data: { value: number }[];
    color?: string;
  };
  className?: string;
  variant?: "default" | "hero";
}

export function KPICard({
  label,
  headline,
  trend,
  sparkline,
  className = "",
  variant = "default",
}: Props) {
  const sizeClasses = variant === "hero" ? "p-6 min-h-[160px]" : "p-4 min-h-[140px]";

  const labelSize = variant === "hero" ? "text-xs" : "text-[10px]";
  const headlineSize = variant === "hero" ? "text-3xl" : "text-2xl";

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 ${sizeClasses} ${className ?? ""}`}
    >
      <div className="flex flex-col h-full justify-between">
        <div>
          <div
            className={`${labelSize} font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2`}
          >
            {label}
          </div>
          <div
            className={`${headlineSize} font-bold text-[var(--brand-ink)] dark:text-gray-100 mb-2`}
          >
            {headline}
          </div>
          {trend && (
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <span
                className={`flex items-center gap-0.5 ${
                  trend.direction === "up"
                    ? "text-[var(--color-success)]"
                    : trend.direction === "down"
                      ? "text-[var(--color-danger)]"
                      : "text-gray-400"
                }`}
              >
                {trend.direction === "up" && <ArrowUp size={12} />}
                {trend.direction === "down" && <ArrowDown size={12} />}
                {trend.direction === "neutral" && <Minus size={12} />}
                <span className="font-medium">
                  {trend.direction === "up" ? "+" : ""}
                  {trend.value}%
                </span>
              </span>
              {trend.label && <span>{trend.label}</span>}
            </div>
          )}
        </div>
        {sparkline && (
          <div className="h-6 w-full mt-3">
            {sparkline.data && sparkline.data.length > 0 && (
              <svg
                viewBox={`0 0 ${sparkline.data.length * 10} 24`}
                className="w-full h-full"
                preserveAspectRatio="none"
                aria-label="Trend sparkline"
                role="img"
              >
                <title>Sparkline chart showing trend</title>
                <polyline
                  fill="none"
                  stroke={sparkline.color || "var(--brand-ink)"}
                  strokeWidth="1"
                  points={sparkline.data
                    .map((d, i) => {
                      const x = i * 10 + 5;
                      const y =
                        24 - (d.value / Math.max(...sparkline.data!.map((v) => v.value))) * 20 - 2;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
              </svg>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
