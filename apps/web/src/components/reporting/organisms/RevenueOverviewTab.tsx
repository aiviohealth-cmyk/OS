"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useRevenueKPIs } from "@/hooks/useRevenueKPIs";
import { BarChart3 } from "lucide-react";
import { useState } from "react";
import { ISTSparkline } from "../molecules/ISTSparkline";
import { PlanISTBarChart } from "../molecules/PlanISTBarChart";
import { RevenueKPIGrid } from "../molecules/RevenueKPIGrid";
import { YearAveragesChart, YearComparisonChart } from "../molecules/YearComparisonChart";
import { YearProgressBar } from "../molecules/YearProgressBar";

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800 rounded-[8px]" />
        ))}
      </div>
      <div className="h-4 w-24 bg-gray-100 dark:bg-gray-800 rounded-[8px]" />
      <div className="h-56 bg-gray-100 dark:bg-gray-800 rounded-[8px]" />
      <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-[8px]" />
    </div>
  );
}

export function RevenueOverviewTab() {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const { data, isLoading, isError } = useRevenueKPIs(period);

  return (
    <div className="space-y-4">
      {/* Period toggle - underline-tab pattern (Anti-Mono compliant) */}
      <div className="flex gap-6 border-b border-gray-200 dark:border-gray-700 w-fit">
        <button
          type="button"
          onClick={() => setPeriod("month")}
          className={`pb-2 text-sm font-medium transition-colors border-b-2 ${
            period === "month"
              ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
              : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          }`}
        >
          Monat
        </button>
        <button
          type="button"
          onClick={() => setPeriod("year")}
          className={`pb-2 text-sm font-medium transition-colors border-b-2 ${
            period === "year"
              ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
              : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          }`}
        >
          Jahr
        </button>
      </div>

      {isLoading && <Skeleton />}

      {isError && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-[8px] text-red-700 dark:text-red-300 text-sm">
          Daten konnten nicht geladen werden.
        </div>
      )}

      {!isLoading && !data && !isError && (
        <EmptyState
          icon={BarChart3}
          title="Keine Umsatzdaten verfügbar"
          description="Sobald Umsatzdaten vorliegen, werden diese hier als Übersicht angezeigt."
        />
      )}

      {data && (
        <>
          <RevenueKPIGrid data={data} period={period} />
          <YearProgressBar istEur={data.year.jahresIstEur} planEur={data.year.jahresplanEur} />
          {period === "month" ? (
            <>
              <PlanISTBarChart data={data.chartData} />
              <ISTSparkline data={data.chartData} />
            </>
          ) : (
            <>
              <YearComparisonChart data={data.yearComparisonData || []} />
              <YearAveragesChart data={data.yearComparisonData || []} />
            </>
          )}
        </>
      )}
    </div>
  );
}
