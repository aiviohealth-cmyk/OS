"use client";

import { useState } from "react";
import { useRevenueKPIs } from "@/hooks/useRevenueKPIs";
import { RevenueKPIGrid } from "../molecules/RevenueKPIGrid";
import { PlanISTBarChart } from "../molecules/PlanISTBarChart";
import { ISTSparkline } from "../molecules/ISTSparkline";
import { YearProgressBar } from "../molecules/YearProgressBar";
import { YearComparisonChart, YearAveragesChart } from "../molecules/YearComparisonChart";

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <div key={i} className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        ))}
      </div>
      <div className="h-4 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
      <div className="h-56 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-xl" />
    </div>
  );
}

export function RevenueOverviewTab() {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const { data, isLoading, isError } = useRevenueKPIs(period);

  return (
    <div className="space-y-4">
      {/* Period toggle */}
      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1 w-fit">
        <button
          type="button"
          onClick={() => setPeriod("month")}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
            period === "month"
              ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          }`}
        >
          Monat
        </button>
        <button
          type="button"
          onClick={() => setPeriod("year")}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
            period === "year"
              ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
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
