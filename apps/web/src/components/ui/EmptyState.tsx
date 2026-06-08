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
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    variant?: "rainbow" | "secondary";
  };
  className?: string;
  iconClassName?: string;
  actionClassName?: string;
  emptyStateType?: EmptyStateType;
  showIllustration?: boolean;
  filterPills?: string[];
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
  showIllustration: showIllustrationProp = true,
  filterPills = [],
}: EmptyStateProps) {
  const config = emptyStateConfig[emptyStateType];
  const showIllustration = emptyStateType === "empty-list" ? false : showIllustrationProp;

  return (
    <div
      className={`flex flex-col items-center justify-center py-16 gap-6 text-center bg-[var(--surface-warm-2)] shadow-[0_4px_12px_rgba(10,10,15,0.08)] rounded-xl p-8 ${className}`}
      aria-label={config.ariaLabel}
    >
      {showIllustration && (
        <Icon
          className={iconClassName ?? "h-20 w-20 md:h-[120px] md:w-[120px] text-brand-ink"}
          style={{ minWidth: "80px", minHeight: "80px" }}
        />
      )}
      <h3 className="text-h3 font-semibold text-brand-ink">{title}</h3>
      {description && <p className="text-body text-brand-slate max-w-md">{description}</p>}
      {filterPills.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center max-w-md">
          {filterPills.map((pill) => (
            <span
              key={pill}
              className="inline-flex items-center gap-1 px-3 py-1 text-sm bg-brand-mist text-brand-slate rounded-full"
            >
              {pill}
            </span>
          ))}
        </div>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={
            actionClassName ??
            "mt-4 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 bg-brand-ink text-white font-medium rounded-lg hover:bg-brand-slate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          }
        >
          <span>{action.label}</span>
        </button>
      )}
      {secondaryAction && (
        <button
          type="button"
          onClick={secondaryAction.onClick}
          className={`mt-2 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 ${
            secondaryAction.variant === "rainbow"
              ? "bg-[length:200%_200%] text-white hover:opacity-90"
              : "border border-brand-ink text-brand-ink hover:bg-brand-mist"
          }`}
          style={
            secondaryAction.variant === "rainbow"
              ? {
                  backgroundImage:
                    "linear-gradient(135deg, #FF00FF 0%, #FF0000 16.7%, #FF8C00 33.3%, #FFFF00 50%, #00FF00 66.7%, #00FFFF 83.3%, #0000FF 100%)",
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
