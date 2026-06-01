"use client";

import { useRevenueKPIs } from "@/hooks/useRevenueKPIs";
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
          <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        ))}
      </div>
      <div className="h-4 w-24 bg-gray-100 dark:bg-gray-800 rounded" />
      <div className="h-56 bg-gray-100 dark:bg-gray-800 rounded-xl" />
      <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-xl" />
    </div>
  );
}

export function RevenueOverviewTab() {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const { data, isLoading, isError } = useRevenueKPIs(period);

  return (
    <div className="space-y-4">
      {/* Period toggle */}
      <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
        <button
          type="button"
          onClick={() => setPeriod("month")}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
            period === "month"
              ? "bg-white dark:bg-gray-700 text-[var(--brand-ink)] dark:text-gray-400 shadow-sm"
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
              ? "bg-white dark:bg-gray-700 text-[var(--brand-ink)] dark:text-gray-400 shadow-sm"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          }`}
        >
          Jahr
        </button>
      </div>

      {isLoading && <Skeleton />}

      {isError && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          Daten konnten nicht geladen werden.
        </div>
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
