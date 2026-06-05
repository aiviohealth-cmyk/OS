"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { useRevenueKPIs } from "@/hooks/useRevenueKPIs";
import { BarChart3, Loader2 } from "lucide-react";
import { useState } from "react";
import { ISTSparkline } from "../molecules/ISTSparkline";
import { PlanISTBarChart } from "../molecules/PlanISTBarChart";
import { RevenueKPIGrid } from "../molecules/RevenueKPIGrid";
import { YearAveragesChart, YearComparisonChart } from "../molecules/YearComparisonChart";
import { YearProgressBar } from "../molecules/YearProgressBar";

function Skeleton({ showProgress }: { showProgress?: boolean }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <div key={i} className="skeleton-shimmer h-24 rounded-[8px]" />
        ))}
      </div>
      <div className="skeleton-shimmer h-4 w-24 rounded-[8px]" />
      <div className="skeleton-shimmer h-56 rounded-[8px]" />
      <div className="skeleton-shimmer h-32 rounded-[8px]" />
      {showProgress && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Daten werden geladen…</span>
            <span>Bitte warten</span>
          </div>
          <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--brand-ink)] rounded-full animate-[progress_8s_ease-in-out_infinite]"
              style={{ width: "60%" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function RevenueOverviewTab() {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const { data, isLoading, isError } = useRevenueKPIs(period);
  const loadingTier = useDelayedLoading(isLoading);

  return (
    <div className="space-y-4">
      {/* Period toggle */}
      <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
        <button
          type="button"
          onClick={() => setPeriod("month")}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
            period === "month"
              ? "bg-[var(--brand-ink)] text-white dark:text-white shadow-sm"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          }`}
        >
          Monat
        </button>
        <button
          type="button"
          onClick={() => setPeriod("year")}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
            period === "year"
              ? "bg-[var(--brand-ink)] text-white dark:text-white shadow-sm"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          }`}
        >
          Jahr
        </button>
      </div>

      {loadingTier === "spinner" && (
        <div className="flex justify-center py-8">
          <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" />
        </div>
      )}

      {loadingTier === "skeleton" && <Skeleton />}
      {loadingTier === "skeleton-progress" && <Skeleton showProgress />}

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
