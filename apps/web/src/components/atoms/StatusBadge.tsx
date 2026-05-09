import type React from "react";

interface StatusBadgeProps {
  status: "draft" | "pending" | "complete" | "sync-pending" | "error";
  size?: "sm" | "md";
}

const statusConfig = {
  draft: { label: "Draft", variant: "default" as const },
  pending: { label: "Pending", variant: "warning" as const },
  complete: { label: "Complete", variant: "success" as const },
  "sync-pending": { label: "Syncing...", variant: "info" as const },
  error: { label: "Sync Error", variant: "error" as const },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const config = statusConfig[status];

  const variantStyles = {
    default: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50",
    success:
      "bg-success-100 text-success-900 dark:bg-success-900/20 dark:text-success-300",
    error:
      "bg-error-100 text-error-900 dark:bg-error-900/20 dark:text-error-300",
    warning:
      "bg-accent-100 text-accent-900 dark:bg-accent-900/20 dark:text-accent-300",
    info: "bg-primary-100 text-primary-900 dark:bg-primary-900/20 dark:text-primary-300",
  };

  const sizeStyles = {
    sm: "px-2 py-1 text-caption font-medium rounded-xs",
    md: "px-3 py-1.5 text-body font-medium rounded-sm",
  };

  const dotColor = {
    default: "bg-slate-400",
    success: "bg-success-500",
    error: "bg-error-500",
    warning: "bg-accent-500",
    info: "bg-primary-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${variantStyles[config.variant]} ${sizeStyles[size]}`}
    >
      <span
        className={`inline-block w-1.5 h-1.5 rounded-full ${dotColor[config.variant]}`}
      />
      {config.label}
    </span>
  );
};

StatusBadge.displayName = "StatusBadge";
