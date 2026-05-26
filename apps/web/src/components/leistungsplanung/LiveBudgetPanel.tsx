"use client";

function Zap({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function AlertTriangle({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
import type { LiveBudget, LiveBudgetLine } from "@/lib/api/leistungsplanung";

interface LiveBudgetPanelProps {
  budget: LiveBudget | undefined;
  isLoading: boolean;
}

function formatCents(cents: number) {
  return (cents / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
  });
}

function BudgetBar({ line }: { line: LiveBudgetLine }) {
  const hasLimit = line.budgetCents > 0;
  const pct = hasLimit ? Math.min((line.plannedCents / line.budgetCents) * 100, 100) : 0;
  const exceeded = line.exceeded;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-700">{line.labelDe}</span>
        {line.plannedCents > 0 && (
          <span className={`text-xs font-semibold ${exceeded ? "text-red-600" : "text-gray-700"}`}>
            {formatCents(line.plannedCents)}
            {hasLimit && (
              <span className="text-gray-400 font-normal"> / {formatCents(line.budgetCents)}</span>
            )}
          </span>
        )}
      </div>

      {hasLimit && (
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              exceeded ? "bg-red-500" : pct > 90 ? "bg-amber-400" : "bg-emerald-500"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {!hasLimit && line.plannedCents === 0 && <div className="h-2 bg-gray-50 rounded-full" />}

      {exceeded && (
        <div className="flex items-center gap-1 text-[11px] text-red-600 font-medium">
          <AlertTriangle className="w-3 h-3" />
          Budget überschritten um {formatCents(Math.abs(line.freeCents))}
        </div>
      )}

      {!exceeded && hasLimit && line.freeCents > 0 && (
        <p className="text-[11px] text-gray-400">Noch {formatCents(line.freeCents)} verfügbar</p>
      )}
    </div>
  );
}

export function LiveBudgetPanel({ budget, isLoading }: LiveBudgetPanelProps) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 bg-gray-100 rounded w-1/2" />
            <div className="h-2 bg-gray-50 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
        <h3 className="text-sm font-semibold text-gray-900 flex-1">Budget-Übersicht</h3>
        <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
          <Zap className="w-3 h-3" />
          LIVE
        </span>
      </div>

      <div className="p-4 space-y-5">
        {!budget ? (
          <p className="text-sm text-gray-400 text-center py-4">Kein Pflegegrad hinterlegt</p>
        ) : (
          <>
            <BudgetBar line={budget.sgb_xi_36} />
            <BudgetBar line={budget.sgb_xi_45b} />
            <BudgetBar line={budget.sgb_xi_37_3} />
            <BudgetBar line={budget.sgb_v} />
            {budget.privat.plannedCents > 0 && <BudgetBar line={budget.privat} />}
          </>
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-gray-100">
        <p className="text-[11px] text-gray-400">
          Berechnung basiert auf Poolleistungen + zugewiesenen Einsatzpositionen
        </p>
      </div>
    </div>
  );
}
