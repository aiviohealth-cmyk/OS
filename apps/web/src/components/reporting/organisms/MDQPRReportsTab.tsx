"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { useMDK, useQPR } from "@/hooks/useRevenueKPIs";
import { MDKScoreCard } from "../molecules/MDKScoreCard";
import { QPRReportCard } from "../molecules/QPRReportCard";
import { ClipboardList, FileText, Loader2 } from "lucide-react";

function Skeleton({ showProgress }: { showProgress?: boolean }) {
  return (
    <div className="space-y-4">
      <div className="skeleton-shimmer h-64 rounded-[8px]" />
      <div className="skeleton-shimmer h-48 rounded-[8px]" />
      {showProgress && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Daten werden geladen…</span>
            <span>Bitte warten</span>
          </div>
          <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--brand-ink)] rounded-full" style={{ width: "60%" }} />
          </div>
        </div>
      )}
    </div>
  );
}

export function MDQPRReportsTab() {
  const { data: mdkData, isLoading: mdkLoading } = useMDK();
  const { data: qprData, isLoading: qprLoading } = useQPR();
  const isLoading = mdkLoading || qprLoading;
  const loadingTier = useDelayedLoading(isLoading);

  if (loadingTier === "spinner") {
    return (
      <div className="flex justify-center py-8">
        <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" />
      </div>
    );
  }

  if (loadingTier === "skeleton") return <Skeleton />;
  if (loadingTier === "skeleton-progress") return <Skeleton showProgress />;

  if (isLoading) return null;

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
            icon={ClipboardList}
            iconClassName="h-[120px] w-[120px] text-brand-ink"
            title="KI hilft dir Pflegeprozesse für die MDK-Begutachtung zusammenzufassen."
            description="Starte die KI-Analyse um eine vorbereitete Zusammenfassung für den MDK zu erhalten."
            emptyStateType="first-use"
            action={{
              label: "MDK-Analyse starten",
              onClick: () => {},
            }}
            actionClassName="mt-2 inline-flex items-center gap-2 px-6 h-11 bg-brand-ink text-white font-medium rounded-lg hover:bg-brand-slate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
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
            emptyStateType="empty-list"
          />
        )}
      </section>
    </div>
  );
}
