"use client";

import { useMDK, useQPR } from "@/hooks/useRevenueKPIs";
import { MDKScoreCard } from "../molecules/MDKScoreCard";
import { QPRReportCard } from "../molecules/QPRReportCard";

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      <div className="h-48 bg-slate-100 dark:bg-slate-800 rounded-xl" />
    </div>
  );
}

export function MDQPRReportsTab() {
  const { data: mdkData, isLoading: mdkLoading } = useMDK();
  const { data: qprData, isLoading: qprLoading } = useQPR();

  if (mdkLoading || qprLoading) return <Skeleton />;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
          MDK-Vorbereitung
        </h2>
        {mdkData ? (
          <MDKScoreCard data={mdkData} />
        ) : (
          <p className="text-sm text-slate-400">Keine Daten verfügbar</p>
        )}
      </section>

      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
          Quartalsberichte
        </h2>
        {qprData ? (
          <div className="space-y-3">
            {qprData.quarters.map((q) => (
              <QPRReportCard
                key={q.id}
                quarter={q}
                isCurrent={q.id === qprData.currentQuarter}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">Keine Daten verfügbar</p>
        )}
      </section>
    </div>
  );
}
