import type React from "react";

interface StatusBadgeProps {
  status: "draft" | "pending" | "complete" | "sync-pending" | "error";
  size?: "sm" | "md";
}

const statusConfig = {
  draft: { label: "Draft", variant: "warning" as const },
  pending: { label: "Pending", variant: "warning" as const },
  complete: { label: "Complete", variant: "success" as const },
  "sync-pending": { label: "Syncing...", variant: "info" as const },
  error: { label: "Sync Error", variant: "error" as const },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "md" }) => {
  const config = statusConfig[status];

  const variantStyles = {
    default: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    success: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
    error: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
    warning: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
    info: "bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-200",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[8pt] font-semibold rounded-[4mm]",
    md: "px-3 py-1 text-[10pt] font-semibold rounded-[4mm]",
  };

  const dotColor = {
    default: "bg-gray-800 dark:bg-gray-200",
    success: "bg-success-800 dark:bg-success-200",
    error: "bg-danger-800 dark:bg-danger-200",
    warning: "bg-warning-800 dark:bg-warning-200",
    info: "bg-info-800 dark:bg-info-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${variantStyles[config.variant]} ${sizeStyles[size]}`}
    >
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${dotColor[config.variant]}`} />
      {config.label}
    </span>
  );
};

StatusBadge.displayName = "StatusBadge";
