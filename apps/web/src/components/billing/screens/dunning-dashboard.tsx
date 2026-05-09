"use client";

import { useState } from "react";
import type { DunningCase, DunningEvent } from "@/lib/api/dunning";
import {
  useDunningStats,
  useDunningCases,
  usePauseDunningCase,
  useResolveDunningCase,
  useInkassoCSVExport,
} from "@/hooks/useDunning";
import { DunningConfigModal } from "@/components/billing/modals/dunning-config-modal";

const LEVEL_LABELS: Record<string, string> = {
  level1: "1. Mahnung",
  level2: "2. Mahnung",
  level3: "3. Mahnung",
  inkasso: "Inkasso",
};

const LEVEL_COLORS: Record<string, string> = {
  level1:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  level2:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  level3: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  inkasso:
    "bg-red-200 text-red-900 dark:bg-red-900/50 dark:text-red-200 font-semibold",
};

const CHANNEL_LABELS: Record<string, string> = {
  email: "E-Mail",
  post: "Post",
  inkasso: "Inkasso",
};

function formatEUR(cents: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

interface DrawerProps {
  case_: DunningCase;
  onClose: () => void;
}

function DunningDetailsDrawer({ case_, onClose }: DrawerProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        className="fixed inset-0 bg-black/30"
        onClick={onClose}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        role="presentation"
      />
      <div className="relative w-full max-w-sm bg-white dark:bg-slate-800 h-full shadow-xl flex flex-col z-50">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 px-4 py-3">
          <div>
            <div className="font-semibold text-gray-900 dark:text-white text-sm">
              #{case_.invoiceNumber}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {case_.kostentraegerName}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl"
            aria-label="Schließen"
          >
            ×
          </button>
        </div>

        {/* Summary */}
        <div className="px-4 py-3 border-b border-gray-100 dark:border-slate-700 flex gap-4 text-sm">
          <div>
            <div className="text-gray-500 text-xs">Betrag</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {formatEUR(case_.amountCents)}
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Stufe</div>
            <div>
              <span
                className={`px-2 py-0.5 rounded text-xs ${LEVEL_COLORS[case_.currentLevel] || ""}`}
              >
                {LEVEL_LABELS[case_.currentLevel] || case_.currentLevel}
              </span>
            </div>
          </div>
          {case_.nextActionAt && (
            <div>
              <div className="text-gray-500 text-xs">Nächste Aktion</div>
              <div className="font-medium text-gray-900 dark:text-white">
                {formatDate(case_.nextActionAt)}
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
            Verlauf
          </h3>
          {case_.events.length === 0 && (
            <p className="text-sm text-gray-400">
              Noch keine Mahnungen versendet.
            </p>
          )}
          <ol className="relative border-l border-gray-200 dark:border-slate-600 space-y-4 ml-2">
            {case_.events.map((ev: DunningEvent) => (
              <li key={ev.id} className="ml-4">
                <div className="absolute -left-1.5 w-3 h-3 rounded-full bg-primary-500 border-2 border-white dark:border-slate-800" />
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                  {formatDate(ev.sentAt)}
                </div>
                <div className="text-sm text-gray-800 dark:text-gray-200">
                  <span
                    className={`mr-2 px-1.5 py-0.5 rounded text-xs ${LEVEL_COLORS[ev.level] || ""}`}
                  >
                    {LEVEL_LABELS[ev.level]}
                  </span>
                  via {CHANNEL_LABELS[ev.channel] || ev.channel}
                  {ev.recipient && (
                    <span className="text-gray-400 ml-1 text-xs">
                      ({ev.recipient})
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export function DunningDashboard() {
  const [configOpen, setConfigOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<DunningCase | null>(null);

  const { data: stats, isLoading: statsLoading } = useDunningStats();
  const { data: cases, isLoading: casesLoading } = useDunningCases();
  const pause = usePauseDunningCase();
  const resolve = useResolveDunningCase();
  const exportCSV = useInkassoCSVExport();

  const inkassoCases = cases?.filter((c) => c.currentLevel === "inkasso") ?? [];
  const activeCases = cases?.filter((c) => c.status === "active") ?? [];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-slate-700">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">
            Mahnwesen
          </h1>
          <button
            type="button"
            onClick={() => setConfigOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            <span>Konfigurieren</span>
            <span>⚙</span>
          </button>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-2.5 text-center">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Aktive Fälle
            </div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {statsLoading ? "—" : (stats?.activeCases ?? 0)}
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2.5 text-center">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Mahnung 1
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {statsLoading ? "—" : (stats?.level1Count ?? 0)}
            </div>
          </div>
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-2.5 text-center">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Inkasso
            </div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {statsLoading ? "—" : (stats?.inkassoCount ?? 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Cases list */}
      <div className="flex-1 overflow-y-auto">
        {casesLoading && (
          <div className="text-center text-gray-400 py-8">Laden…</div>
        )}

        {!casesLoading && activeCases.length === 0 && (
          <div className="text-center text-gray-400 py-10">
            <div className="text-3xl mb-2">✓</div>
            <div className="text-sm">Keine aktiven Mahnfälle</div>
          </div>
        )}

        <div className="divide-y divide-gray-100 dark:divide-slate-700">
          {activeCases.map((c) => (
            <div key={c.id} className="px-4 py-3">
              <button
                type="button"
                className="flex items-start justify-between w-full text-left"
                onClick={() => setSelectedCase(c)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-900 dark:text-white text-sm">
                      #{c.invoiceNumber}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs ${LEVEL_COLORS[c.currentLevel] || ""}`}
                    >
                      {LEVEL_LABELS[c.currentLevel] || c.currentLevel}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {c.kostentraegerName}
                  </div>
                </div>
                <div className="ml-3 text-right shrink-0">
                  <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {formatEUR(c.amountCents)}
                  </div>
                  {c.nextActionAt && (
                    <div className="text-xs text-gray-400 mt-0.5">
                      {formatDate(c.nextActionAt)}
                    </div>
                  )}
                </div>
              </button>

              {/* Row actions */}
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => pause.mutate(c.id)}
                  disabled={pause.isPending}
                  className="flex-1 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-slate-600 rounded hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                >
                  ⏸ Pausieren
                </button>
                <button
                  type="button"
                  onClick={() => resolve.mutate(c.id)}
                  disabled={resolve.isPending}
                  className="flex-1 py-1.5 text-xs font-medium text-green-700 dark:text-green-400 border border-green-300 dark:border-green-700 rounded hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors disabled:opacity-50"
                >
                  ✓ Erledigt
                </button>
                {c.currentLevel === "inkasso" && (
                  <span className="flex-none py-1.5 px-2 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded bg-red-50 dark:bg-red-900/10">
                    Inkasso
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer: Inkasso CSV */}
      {inkassoCases.length > 0 && (
        <div className="px-4 py-3 border-t border-gray-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => exportCSV.mutate()}
            disabled={exportCSV.isPending}
            className="w-full py-2.5 text-sm font-semibold text-red-700 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
          >
            {exportCSV.isPending
              ? "Exportiere…"
              : `Inkasso-CSV exportieren (${inkassoCases.length} Fall${inkassoCases.length !== 1 ? "älle" : ""})`}
          </button>
        </div>
      )}

      {/* Config modal */}
      <DunningConfigModal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
      />

      {/* Details drawer */}
      {selectedCase && (
        <DunningDetailsDrawer
          case_={selectedCase}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  );
}
