"use client";

import type React from "react";
import type { EstimateStatus } from "@/lib/api/kv";

interface KvStatusBadgeProps {
  status: EstimateStatus;
  size?: "sm" | "md";
}

const config: Record<
  EstimateStatus,
  { label: string; classes: string; dot: string }
> = {
  draft: {
    label: "Entwurf",
    classes:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    dot: "bg-slate-400",
  },
  sent: {
    label: "Gesendet",
    classes:
      "bg-primary-100 text-primary-900 dark:bg-primary-900/20 dark:text-primary-300",
    dot: "bg-primary-500",
  },
  accepted: {
    label: "Akzeptiert",
    classes:
      "bg-success-100 text-success-900 dark:bg-success-900/20 dark:text-success-300",
    dot: "bg-success-500",
  },
  rejected: {
    label: "Abgelehnt",
    classes:
      "bg-error-100 text-error-900 dark:bg-error-900/20 dark:text-error-300",
    dot: "bg-error-500",
  },
  expired: {
    label: "Abgelaufen",
    classes:
      "bg-accent-100 text-accent-900 dark:bg-accent-900/20 dark:text-accent-300",
    dot: "bg-accent-500",
  },
};

export const KvStatusBadge: React.FC<KvStatusBadgeProps> = ({
  status,
  size = "md",
}) => {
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

KvStatusBadge.displayName = "KvStatusBadge";
