"use client";

import type { EstimateStatus } from "@/lib/api/kv";
import type React from "react";

interface KvStatusBadgeProps {
  status: EstimateStatus;
  size?: "sm" | "md";
}

const config: Record<EstimateStatus, { label: string; classes: string; dot: string }> = {
  draft: {
    label: "Entwurf",
    classes: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    dot: "bg-gray-400",
  },
  sent: {
    label: "Gesendet",
    classes: "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200",
    dot: "bg-primary-500",
  },
  accepted: {
    label: "Akzeptiert",
    classes: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
    dot: "bg-success-500",
  },
  rejected: {
    label: "Abgelehnt",
    classes: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
    dot: "bg-danger-500",
  },
  expired: {
    label: "Abgelaufen",
    classes: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
    dot: "bg-warning-500",
  },
};

export const KvStatusBadge: React.FC<KvStatusBadgeProps> = ({ status, size = "md" }) => {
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
