"use client";

import type React from "react";
import type { PflegevertragStatus } from "@/lib/api/kv";

interface PflegevertragStatusBadgeProps {
  status: PflegevertragStatus;
  size?: "sm" | "md";
}

const config: Record<
  PflegevertragStatus,
  { label: string; classes: string; dot: string }
> = {
  draft: {
    label: "Entwurf",
    classes:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    dot: "bg-slate-400",
  },
  active: {
    label: "Aktiv",
    classes:
      "bg-success-100 text-success-900 dark:bg-success-900/20 dark:text-success-300",
    dot: "bg-success-500",
  },
  suspended: {
    label: "Ausgesetzt",
    classes:
      "bg-accent-100 text-accent-900 dark:bg-accent-900/20 dark:text-accent-300",
    dot: "bg-accent-500",
  },
  terminated: {
    label: "Beendet",
    classes:
      "bg-error-100 text-error-900 dark:bg-error-900/20 dark:text-error-300",
    dot: "bg-error-500",
  },
};

export const PflegevertragStatusBadge: React.FC<
  PflegevertragStatusBadgeProps
> = ({ status, size = "md" }) => {
  const { label, classes, dot } = config[status];
  const sizeClass = size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-sm ${classes} ${sizeClass}`}
    >
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};

PflegevertragStatusBadge.displayName = "PflegevertragStatusBadge";
