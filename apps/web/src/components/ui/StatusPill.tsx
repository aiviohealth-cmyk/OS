import { twMerge } from "tailwind-merge";

export interface StatusPillProps {
  status: "active" | "inactive" | "draft" | "planned" | "live" | "conflict" | "waiting";
  size?: "sm" | "md";
  className?: string;
}

export const STATUS_CONFIG = {
  active: { label: "Aktiv", family: "success" as const },
  inactive: { label: "Inaktiv", family: "neutral" as const },
  draft: { label: "Entwurf", family: "warning" as const },
  planned: { label: "Geplant", family: "info" as const },
  live: { label: "Live", family: "success" as const },
  conflict: { label: "Konflikt", family: "danger" as const },
  waiting: { label: "Wartet", family: "warning" as const },
} as const;

const FAMILY_CLASSES: Record<string, string> = {
  success: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
  warning: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
  danger: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
  info: "bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-200",
  neutral: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
};

const BASE = "inline-flex items-center";
const ANATOMY = "px-2 py-0.5 rounded-[4mm] font-semibold text-[8pt]";

export function StatusPill({
  status,
  size = "md", // kept for API compatibility, but no longer affects anatomy (BG v1.0.23 Kap. 02 Δ3: anatomy is canonical)
  className = "",
  children,
}: StatusPillProps & { children?: React.ReactNode }) {
  const config = STATUS_CONFIG[status];
  if (!config) return null;

  const familyClasses = FAMILY_CLASSES[config.family];

  return (
    <span className={twMerge(BASE, className, ANATOMY, familyClasses)}>
      {children}
      {config.label}
    </span>
  );
}
