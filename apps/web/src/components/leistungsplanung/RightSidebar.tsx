"use client";

import { useState } from "react";
import { FileText, Plus, Sparkles, ChevronDown, ChevronUp } from "lucide-react";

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
  budget?: {
    used: number;
    total: number;
    remaining: number;
  };
  onCreateKv?: () => void;
  onAiOptimize?: () => void;
  onCreateVersion?: () => void;
}

export function RightSidebar({
  patientId,
  planId,
  versions,
  budget,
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
            {budget ? (
              <BudgetOverview budget={budget} />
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

function BudgetOverview({
  budget,
}: { budget: { used: number; total: number; remaining: number } }) {
  const percentage = budget.total > 0 ? (budget.used / budget.total) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">Verwendet</span>
        <span className="text-sm font-semibold text-gray-900">€{budget.used.toFixed(2)}</span>
      </div>
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">Gesamtbudget: €{budget.total.toFixed(2)}</span>
        <span className="font-medium text-gray-700">{percentage.toFixed(0)}%</span>
      </div>
      <div className="pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">Verfügbar</span>
          <span className="text-sm font-semibold text-emerald-700">
            €{budget.remaining.toFixed(2)}
          </span>
        </div>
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
