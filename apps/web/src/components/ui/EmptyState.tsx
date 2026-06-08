"use client";

import type { LucideIcon } from "lucide-react";
import * as React from "react";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  iconClassName?: string;
  actionClassName?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
  iconClassName,
  actionClassName,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-16 gap-6 text-center bg-[var(--surface-warm-2)] ${className}`}
    >
      <Icon
        className={iconClassName ?? "h-20 w-20 md:h-32 md:w-32 text-brand-ink"}
        style={{ minWidth: "80px", minHeight: "80px" }}
      />
      <h3 className="text-h3 font-semibold text-brand-ink">{title}</h3>
      {description && <p className="text-body text-brand-slate max-w-md">{description}</p>}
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
    </div>
  );
}
