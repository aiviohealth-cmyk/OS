"use client";

import type { LucideIcon } from "lucide-react";
import * as React from "react";

export type EmptyStateType = "first-use" | "empty-list" | "filtered-empty" | "error-empty";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: "rainbow" | "secondary";
  };
  className?: string;
  iconClassName?: string;
  actionClassName?: string;
  emptyStateType?: EmptyStateType;
  showIllustration?: boolean;
  filterPills?: Array<string | { label: string; onRemove?: () => void }>;
}

const emptyStateConfig: Record<EmptyStateType, { ariaLabel: string; titlePrefix?: string }> = {
  "first-use": {
    ariaLabel: "Erstnutzung - noch keine Daten vorhanden",
    titlePrefix: "Willkommen!",
  },
  "empty-list": {
    ariaLabel: "Leere Liste",
    titlePrefix: "Noch keine Einträge",
  },
  "filtered-empty": {
    ariaLabel: "Keine Ergebnisse für diese Filter",
    titlePrefix: "Keine Treffer",
  },
  "error-empty": {
    ariaLabel: "Fehler beim Laden der Daten",
    titlePrefix: "Fehler",
  },
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className = "",
  iconClassName,
  actionClassName,
  emptyStateType = "empty-list",
  showIllustration = true,
  filterPills = [],
}: EmptyStateProps) {
  const config = emptyStateConfig[emptyStateType];

  return (
    <div
      className={`flex flex-col items-center justify-center py-16 gap-6 text-center bg-[var(--surface-warm-2)] shadow-sm rounded-xl p-8 ${className ?? ""}`}
      aria-label={config.ariaLabel}
    >
      {showIllustration && (
        <Icon
          className={iconClassName ?? "h-20 w-20 md:h-[120px] md:w-[120px] text-[var(--brand-ink)]"}
          style={{ minWidth: "80px", minHeight: "80px" }}
        />
      )}
      <h3 className="text-h3 font-semibold text-[var(--brand-ink)]">{title}</h3>
      {description && <p className="text-body text-[var(--brand-slate)] max-w-md">{description}</p>}
      {filterPills.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center max-w-md">
          {filterPills.map((pill) => {
            const label = typeof pill === "string" ? pill : pill.label;
            const onRemove = typeof pill === "string" ? undefined : pill.onRemove;
            return (
              <span
                key={label}
                data-filter-pill={label}
                className="inline-flex items-center gap-1 px-3 py-1 text-sm bg-[var(--brand-mist)] text-[var(--brand-slate)] rounded-full border border-[var(--pill-active-border)] border-b-2"
              >
                {label}
                {onRemove && (
                  <button
                    type="button"
                    onClick={onRemove}
                    className="ml-1.5 w-4 h-4 rounded-full bg-[var(--gray-300)] hover:bg-[var(--gray-400)] flex items-center justify-center"
                    aria-label={`Entferne Filter ${label}`}
                  >
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Entferne Filter</title>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          disabled={action.disabled}
          className="mt-4 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-disabled={action.disabled}
        >
          <span>{action.label}</span>
        </button>
      )}
      {secondaryAction && (
        <button
          type="button"
          onClick={secondaryAction.onClick}
          disabled={secondaryAction.disabled}
          className={`mt-2 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
            secondaryAction.variant === "rainbow"
              ? "bg-[length:200%_200%] text-white hover:opacity-90"
              : "border border-[var(--brand-ink)] text-[var(--brand-ink)] hover:bg-[var(--brand-mist)]"
          }`}
          aria-disabled={secondaryAction.disabled}
          style={
            secondaryAction.variant === "rainbow"
              ? {
                  backgroundImage:
                    "linear-gradient(135deg, #FF006E, #FF4500, #FF9900, #FFD700, #00DD44, #00BBFF, #7B2FFF, #FF006E)",
                }
              : undefined
          }
        >
          <span>{secondaryAction.label}</span>
        </button>
      )}
    </div>
  );
}
