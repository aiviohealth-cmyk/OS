"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useMDK, useQPR } from "@/hooks/useRevenueKPIs";
import { MDKScoreCard } from "../molecules/MDKScoreCard";
import { QPRReportCard } from "../molecules/QPRReportCard";
import { FileText, ShieldCheck } from "lucide-react";

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-64 bg-gray-100 dark:bg-gray-800 rounded-xl" />
      <div className="h-48 bg-gray-100 dark:bg-gray-800 rounded-xl" />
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
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
          MDK-Vorbereitung
        </h2>
        {mdkData ? (
          <MDKScoreCard data={mdkData} />
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="Keine MDK-Daten verfügbar"
            description="Sobald MDK-Vorbereitungsdaten vorliegen, werden diese hier angezeigt."
          />
        )}
      </section>

      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
          Quartalsberichte
        </h2>
        {qprData ? (
          <div className="space-y-3">
            {qprData.quarters.map((q) => (
              <QPRReportCard key={q.id} quarter={q} isCurrent={q.id === qprData.currentQuarter} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="Keine Quartalsberichte verfügbar"
            description="Quartalsberichte werden automatisch erstellt und hier angezeigt."
          />
        )}
      </section>
    </div>
  );
}
