"use client";

import type React from "react";
import type { PlanSnapshot } from "@/lib/types/planning";

interface VersionSelectorBarProps {
  snapshots: PlanSnapshot[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isLoading?: boolean;
}

function formatLabel(snap: PlanSnapshot): string {
  if (snap.status === "draft") {
    const d = new Date(snap.createdAt);
    const dateStr = d.toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return `Entwurf v${snap.versionNumber} — ${dateStr}`;
  }
  return `Freigegeben v${snap.versionNumber}`;
}

export const VersionSelectorBar: React.FC<VersionSelectorBarProps> = ({
  snapshots,
  selectedId,
  onSelect,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div
        aria-busy="true"
        className="flex items-center gap-2 px-4 md:px-6 py-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
      >
        <div className="h-6 w-14 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    );
  }

  if (snapshots.length === 0) return null;

  return (
    <div
      role="toolbar"
      aria-label="Versionsauswahl"
      className="flex items-center gap-2 px-4 md:px-6 py-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
    >
      <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
        Version:
      </span>

      <div
        className="flex gap-1 overflow-x-auto flex-1"
        style={{ scrollbarWidth: "none" }}
      >
        {snapshots.map((snap) => {
          const isSelected = snap.id === selectedId;
          const isDraft = snap.status === "draft";

          return (
            <button
              key={snap.id}
              type="button"
              onClick={() => onSelect(snap.id)}
              aria-pressed={isSelected}
              className={[
                "shrink-0 flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap",
                isSelected
                  ? isDraft
                    ? "bg-amber-100 text-amber-800 ring-1 ring-amber-400 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-600"
                    : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:text-emerald-300 dark:ring-emerald-600"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700",
              ].join(" ")}
            >
              {formatLabel(snap)}
              {snap.autoAssigned && (
                <span className="rounded bg-slate-200/80 px-1 py-0.5 text-[10px] dark:bg-slate-700">
                  🤖 Auto
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
