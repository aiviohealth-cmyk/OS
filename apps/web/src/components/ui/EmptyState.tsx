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
      className={`flex flex-col items-center justify-center py-16 gap-3 text-center ${className}`}
    >
      <Icon className={iconClassName ?? "h-12 w-12 text-brand-slate"} />
      <h3 className="text-h3 font-semibold text-brand-ink">{title}</h3>
      {description && <p className="text-body text-brand-slate max-w-md">{description}</p>}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={
            actionClassName ??
            "mt-2 inline-flex items-center gap-2 px-4 py-2 bg-brand-ink text-white font-medium rounded-lg hover:bg-brand-slate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          }
        >
          <span>{action.label}</span>
        </button>
      )}
    </div>
  );
}
