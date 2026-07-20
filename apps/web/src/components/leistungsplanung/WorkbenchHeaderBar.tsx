"use client";

import { ExternalLink } from "lucide-react";

interface WorkbenchHeaderBarProps {
  versorgungsbeginn?: string;
  bearbeiter: string;
  letzteAenderung: string;
  planungFreigegeben: boolean;
  unterschriftKlient: boolean;
  budgetNutzung?: {
    used: number;
    total: number;
    remaining: number;
  };
}

export function WorkbenchHeaderBar({
  versorgungsbeginn,
  bearbeiter,
  letzteAenderung,
  planungFreigegeben = false,
  unterschriftKlient = false,
  budgetNutzung,
}: WorkbenchHeaderBarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-gray-200">
      <div className="flex items-center gap-3 flex-wrap">
        {/* Status Badges */}
        <StatusBadge
          label="Planung freigegeben"
          isActive={planungFreigegeben}
          activeColor="bg-emerald-50 text-emerald-700 border-emerald-200"
          dotColor="bg-emerald-500"
        />
        <StatusBadge
          label="Unterschrift Klient"
          isActive={unterschriftKlient}
          activeColor="bg-orange-50 text-orange-700 border-orange-200"
          dotColor="bg-orange-500"
        />

        {/* Meta Info */}
        {versorgungsbeginn && (
          <span className="text-xs text-gray-500">
            Versorgungsbeginn: {new Date(versorgungsbeginn).toLocaleDateString("de-DE")}
          </span>
        )}
        <span className="text-xs text-gray-500">Bearbeiter: {bearbeiter}</span>
        <span className="text-xs text-gray-400">Letzte Änderung: {letzteAenderung}</span>
      </div>

      {/* Budget Ring */}
      {budgetNutzung && (
        <BudgetRing
          used={budgetNutzung.used}
          total={budgetNutzung.total}
          remaining={budgetNutzung.remaining}
        />
      )}
    </div>
  );
}

function StatusBadge({
  label,
  isActive,
  activeColor,
  dotColor,
}: {
  label: string;
  isActive: boolean;
  activeColor: string;
  dotColor: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
        isActive ? activeColor : "bg-gray-50 text-gray-500 border-gray-200"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? dotColor : "bg-gray-300"}`} />
      {label}
    </span>
  );
}

function BudgetRing({
  used,
  total,
  remaining,
}: { used: number; total: number; remaining: number }) {
  const percentage = total > 0 ? (used / total) * 100 : 0;
  const circumference = 2 * Math.PI * 36; // r=36
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-12 h-12">
        <svg
          className="w-12 h-12 transform -rotate-90"
          viewBox="0 0 80 80"
          role="img"
          aria-labelledby="budget-ring-title"
        >
          <title id="budget-ring-title">Budget usage: {Math.round(percentage)}%</title>
          {/* Background circle */}
          <circle
            cx="40"
            cy="40"
            r="36"
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-gray-200"
          />
          {/* Progress circle */}
          <circle
            cx="40"
            cy="40"
            r="36"
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="text-brand-ink transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-semibold text-gray-700">{Math.round(percentage)}%</span>
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs text-gray-500">Restbudget</div>
        <div className="text-sm font-semibold text-gray-900">€{remaining.toFixed(2)}</div>
      </div>
    </div>
  );
}
