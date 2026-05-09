"use client";

import type React from "react";
import type { LeistungsnachweisStatus } from "@/lib/api/kv";

interface LnStatusBadgeProps {
  status: LeistungsnachweisStatus;
  size?: "sm" | "md";
}

const config: Record<
  LeistungsnachweisStatus,
  { label: string; classes: string; dot: string }
> = {
  draft: {
    label: "Entwurf",
    classes:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    dot: "bg-slate-400",
  },
  signed: {
    label: "Unterzeichnet",
    classes:
      "bg-primary-100 text-primary-900 dark:bg-primary-900/20 dark:text-primary-300",
    dot: "bg-primary-500",
  },
  submitted: {
    label: "Eingereicht",
    classes:
      "bg-success-100 text-success-900 dark:bg-success-900/20 dark:text-success-300",
    dot: "bg-success-500",
  },
  billed: {
    label: "Abgerechnet",
    classes:
      "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
    dot: "bg-slate-400",
  },
};

export const LnStatusBadge: React.FC<LnStatusBadgeProps> = ({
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

LnStatusBadge.displayName = "LnStatusBadge";
