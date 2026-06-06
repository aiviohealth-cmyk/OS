"use client";

import type { MDKResponse } from "@/lib/api/reporting";
import { AIButton } from "@/components/ui/AIButton";
import { ShieldCheck, TrendingUp, TrendingDown, Minus } from "lucide-react";

import { Checkbox } from "@/components/ui/Checkbox";

interface Props {
  data: MDKResponse;
}

function ScoreSparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 80;
  const h = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  });
  const lastVal = values[values.length - 1] ?? values[0];
  const firstVal = values[0] ?? 0;
  const trending = (lastVal ?? 0) >= (firstVal ?? 0);
  const color = trending ? "var(--color-success)" : "var(--color-danger)";
  const lastPt = pts[pts.length - 1] ?? "0,0";
  const [endX, endY] = lastPt.split(",");
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className="overflow-visible"
    >
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={endX} cy={endY} r="2.5" fill={color} />
    </svg>
  );
}

function DeltaIndicator({ delta }: { delta: number }) {
  const isPositive = delta > 0;
  const isNeutral = delta === 0;
  const color = isNeutral
    ? "text-gray-500 dark:text-gray-400"
    : isPositive
      ? "text-[var(--color-success)]"
      : "text-[var(--color-danger)]";
  const Icon = isNeutral ? Minus : isPositive ? TrendingUp : TrendingDown;
  const formatted = `${isPositive ? "+" : ""}${delta.toFixed(1).replace(".", ",")} %`;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${color}`}
      title="Veränderung zum Vormonat"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {formatted}
      <span className="font-normal text-gray-400 dark:text-gray-500">ggü. Vormonat</span>
    </span>
  );
}

export function MDKScoreCard({ data }: Props) {
  const scoreColor =
    data.score >= 90
      ? "text-[var(--color-success)]"
      : data.score >= 70
        ? "text-[var(--color-warning)]"
        : "text-[var(--color-danger)]";

  const barColor =
    data.score >= 90
      ? "bg-[var(--ai-gradient)]"
      : data.score >= 70
        ? "bg-[var(--color-warning)]"
        : "bg-[var(--color-danger)]";

  const handleAIAnalysis = () => {
    // TODO: Implement AI analysis trigger
    // For now, disable button until handler is implemented
    // console.log("Triggering MDK-KI-Analyse...");
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-900/40 flex items-center justify-center text-xl flex-shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              MDK-Vorbereitungs-Report
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Stand: {new Date(data.lastUpdated).toLocaleDateString("de-DE")}
            </p>
          </div>
        </div>
        <AIButton
          disabled={true}
          title="KI-Analyse ist in Kürze verfügbar"
          size="sm"
          variant="border"
          icon={<ShieldCheck className="h-4 w-4" />}
        >
          KI-Analyse
        </AIButton>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em] font-medium">
            Bereitschaftsscore
          </span>
          <div className="flex items-center gap-3">
            {data.trendData && data.trendData.length >= 2 && (
              <ScoreSparkline values={data.trendData} />
            )}
            <span className={`text-2xl font-bold ${scoreColor}`}>{data.score} %</span>
          </div>
        </div>
        <div className="w-full h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${data.score}%` }}
            role="progressbar"
            aria-valuenow={data.score}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
          />
        </div>
        {data.delta != null && (
          <div className="mt-1.5">
            <DeltaIndicator delta={data.delta} />
          </div>
        )}
      </div>

      <ul className="space-y-2">
        {data.checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-sm">
            <Checkbox
              checked={item.done}
              onCheckedChange={() => {}}
              disabled={true}
              className="h-5 w-5 rounded-full"
            />
            <span
              className={
                item.done ? "text-gray-700 dark:text-gray-300" : "text-gray-400 dark:text-gray-500"
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
