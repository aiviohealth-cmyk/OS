"use client";

import { useState } from "react";
import { FileText, Plus, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import type { LiveBudget } from "@/lib/api/leistungsplanung";

interface Version {
  id: string;
  version: number;
  createdAt: string;
  status: "entwurf" | "freigegeben" | "in_abrechnung";
}

interface RightSidebarProps {
  patientId: string;
  planId: string;
  versions: Version[];
  liveBudget?: LiveBudget;
  onCreateKv?: () => void;
  onAiOptimize?: () => void;
  onCreateVersion?: () => void;
}

export function RightSidebar({
  patientId,
  planId,
  versions,
  liveBudget,
  onCreateKv,
  onAiOptimize,
  onCreateVersion,
}: RightSidebarProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    budget: true,
    versions: true,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <aside className="w-80 flex-shrink-0 space-y-4">
      {/* Budget Overview */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection("budget")}
          className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60 hover:bg-gray-100 transition-colors"
        >
          <h3 className="text-sm font-semibold text-gray-900">Budgetübersicht</h3>
          {expandedSections.budget ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {expandedSections.budget && (
          <div className="p-4">
            {liveBudget ? (
              <LiveBudgetOverview liveBudget={liveBudget} />
            ) : (
              <p className="text-sm text-gray-500">Keine Budgetdaten verfügbar</p>
            )}
          </div>
        )}
      </div>

      {/* Version Panel */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection("versions")}
          className="w-full flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60 hover:bg-gray-100 transition-colors"
        >
          <h3 className="text-sm font-semibold text-gray-900">Versionen</h3>
          {expandedSections.versions ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {expandedSections.versions && (
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onCreateVersion}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Neue Version
              </button>
              <button
                type="button"
                onClick={onCreateKv}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                KV erstellen
              </button>
            </div>

            <div className="space-y-2">
              {versions.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">Keine Versionen vorhanden</p>
              ) : (
                versions.map((version) => <VersionItem key={version.id} version={version} />)
              )}
            </div>
          </div>
        )}
      </div>

      {/* AI Optimization */}
      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl border border-purple-200 overflow-hidden">
        <div className="p-4">
          <button
            type="button"
            onClick={onAiOptimize}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-sm font-semibold rounded-lg transition-all shadow-sm hover:shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            Optimierungsvorschläge
          </button>
          <p className="text-xs text-purple-700 mt-2 text-center">
            KI-basierte Empfehlungen für effiziente Planung
          </p>
        </div>
      </div>
    </aside>
  );
}

function BudgetLine({
  label,
  plannedCents,
  budgetCents,
}: {
  label: string;
  plannedCents: number;
  budgetCents: number;
}) {
  const pct = budgetCents > 0 ? Math.min((plannedCents / budgetCents) * 100, 100) : 0;
  const exceeded = budgetCents > 0 && plannedCents > budgetCents;
  const fmt = (c: number) =>
    (c / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs text-gray-600 truncate flex-1">{label}</span>
        <span
          className={`text-xs font-medium shrink-0 ${exceeded ? "text-red-600" : "text-gray-700"}`}
        >
          {fmt(plannedCents)}
          {budgetCents > 0 && (
            <span className="text-gray-400 font-normal"> / {fmt(budgetCents)}</span>
          )}
        </span>
      </div>
      {budgetCents > 0 && (
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${exceeded ? "bg-red-500" : pct >= 80 ? "bg-amber-400" : "bg-emerald-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

function LiveBudgetOverview({
  liveBudget,
}: { liveBudget: import("@/lib/api/leistungsplanung").LiveBudget }) {
  const eigenanteil = Object.values(liveBudget).reduce(
    (sum, l) => sum + Math.max(0, l.plannedCents - l.budgetCents),
    0
  );
  const fmt = (c: number) =>
    (c / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });

  return (
    <div className="space-y-3">
      <BudgetLine
        label={liveBudget.sgb_xi_36.labelDe || "Sachleistungen (SGB XI §36)"}
        plannedCents={liveBudget.sgb_xi_36.plannedCents}
        budgetCents={liveBudget.sgb_xi_36.budgetCents}
      />
      <BudgetLine
        label={liveBudget.sgb_xi_37_3.labelDe || "Pflegegeld (§37)"}
        plannedCents={liveBudget.sgb_xi_37_3.plannedCents}
        budgetCents={liveBudget.sgb_xi_37_3.budgetCents}
      />
      <BudgetLine
        label={liveBudget.sgb_xi_45b.labelDe || "Entlastungsbetrag (§45b)"}
        plannedCents={liveBudget.sgb_xi_45b.plannedCents}
        budgetCents={liveBudget.sgb_xi_45b.budgetCents}
      />
      <BudgetLine
        label={liveBudget.sgb_v.labelDe || "Behandlungspflege (SGB V)"}
        plannedCents={liveBudget.sgb_v.plannedCents}
        budgetCents={liveBudget.sgb_v.budgetCents}
      />
      <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
        <span className="text-xs text-gray-500">Eigenanteil/Monat</span>
        <span className="text-xs font-semibold text-gray-700">{fmt(eigenanteil)}</span>
      </div>
    </div>
  );
}

function VersionItem({ version }: { version: Version }) {
  const statusConfig = {
    entwurf: { label: "Entwurf", className: "bg-amber-50 text-amber-700 border-amber-200" },
    freigegeben: {
      label: "Freigegeben",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    in_abrechnung: {
      label: "In Abrechnung",
      className: "bg-blue-50 text-blue-700 border-blue-200",
    },
  };

  const config = statusConfig[version.status] || statusConfig.entwurf;

  return (
    <div className="flex items-center justify-between p-2 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
      <div className="flex items-center gap-2">
        <FileText className="w-4 h-4 text-gray-400" />
        <div>
          <div className="text-xs font-medium text-gray-900">Version {version.version}</div>
          <div className="text-[11px] text-gray-500">
            {new Date(version.createdAt).toLocaleDateString("de-DE")}
          </div>
        </div>
      </div>
      <span className={`text-[11px] px-2 py-0.5 rounded border ${config.className}`}>
        {config.label}
      </span>
    </div>
  );
}
