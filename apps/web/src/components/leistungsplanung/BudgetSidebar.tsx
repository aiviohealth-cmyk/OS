"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getPatientBudgetSummary,
  getKostentraegerEigenanteil,
  type PatientBudgetSummary,
  type KostentraegerEigenanteil,
} from "@/lib/api/leistungsplanung";
import { KostentraegerPopup } from "./KostentraegerPopup";

// ─── Icons ────────────────────────────────────────────────────────────────────

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function AlertTriangleIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEur(cents: number) {
  return (cents / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

type BarColor = "green" | "yellow" | "red";

function barColor(pct: number): BarColor {
  if (pct > 100) return "red";
  if (pct >= 80) return "yellow";
  return "green";
}

const BAR_CLASSES: Record<BarColor, string> = {
  green: "bg-emerald-500",
  yellow: "bg-amber-400",
  red: "bg-red-500",
};

const TEXT_CLASSES: Record<BarColor, string> = {
  green: "text-emerald-700",
  yellow: "text-amber-700",
  red: "text-red-600",
};

// ─── BudgetBar ────────────────────────────────────────────────────────────────

interface BudgetBarProps {
  label: string;
  plannedCents: number;
  budgetCents: number; // 0 = unlimited
}

function BudgetBar({ label, plannedCents, budgetCents }: BudgetBarProps) {
  const hasLimit = budgetCents > 0;
  const rawPct = hasLimit ? (plannedCents / budgetCents) * 100 : 0;
  const clampedPct = Math.min(rawPct, 100);
  const color = hasLimit ? barColor(rawPct) : "green";
  const freeCents = budgetCents - plannedCents;
  const exceeded = hasLimit && plannedCents > budgetCents;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-700 truncate flex-1">{label}</span>
        {plannedCents > 0 && (
          <span className={`text-xs font-semibold shrink-0 ${TEXT_CLASSES[color]}`}>
            {formatEur(plannedCents)}
            {hasLimit && (
              <span className="text-gray-400 font-normal"> / {formatEur(budgetCents)}</span>
            )}
          </span>
        )}
      </div>

      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        {hasLimit ? (
          <div
            className={`h-full rounded-full transition-all duration-300 ${BAR_CLASSES[color]}`}
            style={{ width: `${clampedPct}%` }}
            role="progressbar"
            tabIndex={0}
            aria-valuenow={Math.round(rawPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={label}
          />
        ) : (
          <div className="h-full w-full bg-gray-50 rounded-full" />
        )}
      </div>

      {exceeded && (
        <div className="flex items-center gap-1 text-[11px] text-red-600 font-medium">
          <AlertTriangleIcon className="w-3 h-3 shrink-0" />
          Überschritten um {formatEur(Math.abs(freeCents))}
        </div>
      )}
      {!exceeded && hasLimit && freeCents > 0 && (
        <p className="text-[11px] text-gray-400">Noch {formatEur(freeCents)} verfügbar</p>
      )}
      {!hasLimit && <p className="text-[11px] text-gray-400">Kein Budget-Limit hinterlegt</p>}
    </div>
  );
}

// ─── EigenanteilRow ───────────────────────────────────────────────────────────

interface EigenanteilRowProps {
  item: KostentraegerEigenanteil;
  onEdit: (item: KostentraegerEigenanteil) => void;
}

function EigenanteilRow({ item, onEdit }: EigenanteilRowProps) {
  const label =
    item.splitType === "percentage"
      ? `${item.splitValue}%`
      : `ab ${formatEur(item.splitValue * 100)}`;

  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-800 truncate">
          {item.kostentraegerName ?? item.kostentraegerId}
        </p>
        <p className="text-[11px] text-gray-500">
          {item.splitType === "percentage" ? "Prozent" : "Schwellenwert"} · {label}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="text-[11px] text-blue-600 hover:text-blue-700 shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label={`Kostenträger ${item.kostentraegerName ?? item.kostentraegerId} bearbeiten`}
      >
        Bearbeiten
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface BudgetSidebarProps {
  patientId: string;
  year?: number;
  month?: number;
  onKostentraegerChange?: () => void;
}

export function BudgetSidebar({
  patientId,
  year: yearProp,
  month: monthProp,
  onKostentraegerChange,
}: BudgetSidebarProps) {
  const now = new Date();
  const year = yearProp ?? now.getFullYear();
  const month = monthProp ?? now.getMonth() + 1;
  const [popupOpen, setPopupOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KostentraegerEigenanteil | null>(null);

  const { data: budgetSummary, isLoading: isBudgetLoading } = useQuery<PatientBudgetSummary>({
    queryKey: ["budget-summary", patientId, year, month],
    queryFn: () => getPatientBudgetSummary(patientId, year, month),
    enabled: !!patientId,
  });

  const {
    data: eigenanteile,
    isLoading: isEigenanteilLoading,
    refetch: refetchEigenanteil,
  } = useQuery<KostentraegerEigenanteil[]>({
    queryKey: ["kostentraeger-eigenanteil", patientId],
    queryFn: () => getKostentraegerEigenanteil(patientId),
    enabled: !!patientId,
  });

  function handleAddNew() {
    setEditingItem(null);
    setPopupOpen(true);
  }

  function handleEdit(item: KostentraegerEigenanteil) {
    setEditingItem(item);
    setPopupOpen(true);
  }

  function handlePopupClose() {
    setPopupOpen(false);
    setEditingItem(null);
    refetchEigenanteil();
    onKostentraegerChange?.();
  }

  const noPflegegrad = !isBudgetLoading && budgetSummary && !budgetSummary.pflegegrad;

  return (
    <div className="space-y-4">
      {/* Budget-Übersicht Card */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
          <h3 className="text-sm font-semibold text-gray-900 flex-1">Budget-Übersicht</h3>
          {budgetSummary?.pflegegrad && (
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
              PG {budgetSummary.pflegegrad}
            </span>
          )}
        </div>

        <div className="p-4 space-y-5">
          {isBudgetLoading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                  <div className="h-2 bg-gray-50 rounded-full" />
                </div>
              ))}
            </div>
          ) : noPflegegrad ? (
            <div className="text-center py-4">
              <AlertTriangleIcon className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Kein Pflegegrad hinterlegt</p>
              <p className="text-[11px] text-gray-400 mt-1">Budget-Berechnung nicht möglich</p>
            </div>
          ) : budgetSummary ? (
            <>
              <BudgetBar
                label="§ 36 Pflegesachleistung"
                plannedCents={budgetSummary.sgbXi36.usedCents}
                budgetCents={budgetSummary.sgbXi36.max * 100}
              />
              <BudgetBar
                label="§ 45b Entlastungsbetrag"
                plannedCents={budgetSummary.sgbXi45b.usedCents}
                budgetCents={budgetSummary.sgbXi45b.monthly * 100}
              />
              <BudgetBar
                label="§ 39c Verhinderungspflege"
                plannedCents={budgetSummary.sgbXi39c?.usedCents ?? 0}
                budgetCents={(budgetSummary.sgbXi39c?.max ?? 0) * 100}
              />
              <BudgetBar
                label="§ 37 Pflegegeld"
                plannedCents={budgetSummary.sgbXi37?.usedCents ?? 0}
                budgetCents={(budgetSummary.sgbXi37?.max ?? 0) * 100}
              />
            </>
          ) : (
            <p className="text-sm text-gray-400 text-center py-4">Budget-Daten nicht verfügbar</p>
          )}
        </div>
      </div>

      {/* Eigenanteil / Kostenträger Card */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
          <h3 className="text-sm font-semibold text-gray-900 flex-1">Eigenanteil</h3>
          <button
            type="button"
            onClick={handleAddNew}
            className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 min-h-[44px] min-w-[44px] justify-center"
            aria-label="Kostenträger hinzufügen"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            Hinzufügen
          </button>
        </div>

        <div className="px-4 divide-y divide-gray-50">
          {isEigenanteilLoading ? (
            <div className="py-4 space-y-3 animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-2">
                  <div className="flex-1 space-y-1">
                    <div className="h-3 bg-gray-100 rounded w-3/4" />
                    <div className="h-2 bg-gray-50 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : eigenanteile && eigenanteile.length > 0 ? (
            eigenanteile.map((item) => (
              <EigenanteilRow key={item.id} item={item} onEdit={handleEdit} />
            ))
          ) : (
            <p className="text-xs text-gray-400 text-center py-4">Keine Kostenträger hinterlegt</p>
          )}
        </div>

        {eigenanteile && eigenanteile.length > 0 && (
          <div className="px-4 py-2.5 border-t border-gray-100">
            <button
              type="button"
              onClick={handleAddNew}
              className="w-full text-xs font-medium text-blue-600 hover:text-blue-700 py-2 min-h-[44px]"
            >
              Weiteren Kostenträger hinzufügen
            </button>
          </div>
        )}
      </div>

      {/* KostentraegerPopup */}
      <KostentraegerPopup
        isOpen={popupOpen}
        onClose={handlePopupClose}
        patientId={patientId}
        editingItem={editingItem}
        existingItems={eigenanteile ?? []}
      />
    </div>
  );
}
