import type { QualificationStatus } from "@/lib/api/planning";
import type React from "react";

interface QualificationBadgeProps {
  status: QualificationStatus;
  compact?: boolean;
}

export const QualificationBadge: React.FC<QualificationBadgeProps> = ({
  status,
  compact = false,
}) => {
  const config = {
    ok: {
      icon: "✓",
      label: "Alle Qualifikationen ok",
      className: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
    },
    warning: {
      icon: "⚠",
      label: status.reasons[0] ?? "Qualifikationswarnung",
      className: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
    },
    blocked: {
      icon: "✗",
      label: status.reasons[0] ?? "Qualifikation fehlt",
      className: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
    },
  };

  const { icon, label, className } = config[status.status];

  return (
    <span
      // biome-ignore lint/a11y/useSemanticElements: badge span with status role for accessibility
      role="status"
      aria-label={label}
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${className ?? ""}`}
    >
      <span aria-hidden="true">{icon}</span>
      {!compact && <span>{label}</span>}
    </span>
  );
};
