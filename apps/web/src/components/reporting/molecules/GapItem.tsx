"use client";

import type { DocumentationGap } from "@/lib/api/reporting";
import { AlertTriangle, Check, Loader2, Pencil, X } from "lucide-react";

export interface GapItemProps {
  gap: DocumentationGap;
  aiSuggestion: { text: string; confidence: "high" | "medium" | "low" } | undefined | null;
  onAcceptAI: (gap: DocumentationGap) => void;
  onManualEdit: (gap: DocumentationGap) => void;
  onDismiss: (gap: DocumentationGap) => void;
}

const TYPE_STYLES: Record<
  DocumentationGap["type"],
  { border: string; bg: string; iconFg: string; label: string }
> = {
  critical: {
    border: "border-l-[var(--color-danger)]",
    bg: "bg-red-50 dark:bg-red-950/20",
    iconFg: "text-[var(--color-danger)]",
    label: "Kritisch",
  },
  warning: {
    border: "border-l-[var(--color-warning)]",
    bg: "bg-orange-50 dark:bg-orange-950/20",
    iconFg: "text-[var(--color-warning)]",
    label: "Warnung",
  },
  info: {
    border: "border-l-[var(--color-info)]",
    bg: "bg-blue-50 dark:bg-blue-950/20",
    iconFg: "text-[var(--color-info)]",
    label: "Info",
  },
};

const CONFIDENCE_LABELS: Record<string, string> = {
  high: "Hohe Konfidenz",
  medium: "Mittlere Konfidenz",
  low: "Niedrige Konfidenz",
};

export function GapItem({ gap, aiSuggestion, onAcceptAI, onManualEdit, onDismiss }: GapItemProps) {
  const styles = TYPE_STYLES[gap.type];

  return (
    <div
      className={`${styles.border} ${styles.bg} border border-gray-200 dark:border-gray-700 rounded-lg p-4`}
      style={{ borderLeftWidth: "4px" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle
            className={`${styles.iconFg} h-5 w-5 flex-shrink-0 mt-0.5`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs font-semibold uppercase ${styles.iconFg}`}>
                {styles.label}
              </span>
              <span className="text-xs text-gray-400">{gap.category}</span>
            </div>
            <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">
              {gap.description}
            </p>
            {gap.affectedDate && (
              <p className="text-xs text-gray-400 mt-1">Betroffenes Datum: {gap.affectedDate}</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3">
        {aiSuggestion === undefined ? (
          <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
            <Loader2 size={14} className="animate-spin" />
            KI-Vorschlag wird geladen…
          </div>
        ) : aiSuggestion === null ? (
          <p className="text-xs text-gray-400 py-2">Kein KI-Vorschlag verfügbar</p>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                KI-Vorschlag
              </span>
              <span className="text-xs text-gray-400">
                {CONFIDENCE_LABELS[aiSuggestion.confidence]}
              </span>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{aiSuggestion.text}</p>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onAcceptAI(gap)}
                className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-medium bg-[var(--brand-ink)] text-white rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
                aria-label={`KI-Vorschlag für ${gap.description} übernehmen`}
              >
                <Check size={14} aria-hidden="true" />
                Übernehmen
              </button>
              <button
                type="button"
                onClick={() => onManualEdit(gap)}
                className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
                aria-label={`${gap.description} manuell bearbeiten`}
              >
                <Pencil size={14} aria-hidden="true" />
                Manuell bearbeiten
              </button>
              <button
                type="button"
                onClick={() => onDismiss(gap)}
                className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-medium text-gray-400 hover:text-[var(--color-danger)] rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
                aria-label={`${gap.description} ablehnen`}
              >
                <X size={14} aria-hidden="true" />
                Ablehnen
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
