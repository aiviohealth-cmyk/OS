"use client";

import type React from "react";
import type { LeistungsplanStatus } from "@/lib/api/leistungsplanung";

interface LeistungsplanungStatusBadgeProps {
  status: LeistungsplanStatus;
  className?: string;
}

export const LeistungsplanungStatusBadge: React.FC<LeistungsplanungStatusBadgeProps> = ({
  status,
  className = "",
}) => {
  const styles: Record<LeistungsplanStatus, string> = {
    entwurf:
      "bg-accent-100 text-accent-900 border border-accent-300 dark:bg-accent-900/20 dark:text-accent-300 dark:border-accent-700",
    freigegeben:
      "bg-success-100 text-success-900 border border-success-300 dark:bg-success-900/20 dark:text-success-300 dark:border-success-700",
  };

  const labels: Record<LeistungsplanStatus, string> = {
    entwurf: "Entwurf",
    freigegeben: "Freigegeben",
  };

  const icons: Record<LeistungsplanStatus, string> = {
    entwurf: "✎",
    freigegeben: "✓",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-body font-semibold ${styles[status]} ${className}`}
      aria-label={`Status: ${labels[status]}`}
    >
      <span aria-hidden="true">{icons[status]}</span>
      {labels[status]}
    </span>
  );
};

LeistungsplanungStatusBadge.displayName = "LeistungsplanungStatusBadge";
