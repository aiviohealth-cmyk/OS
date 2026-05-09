import type React from "react";
import type { QualificationStatus } from "@/lib/api/planning";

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
      className: "bg-success-100 text-success-800 dark:bg-success-900/30 dark:text-success-300",
    },
    warning: {
      icon: "⚠",
      label: status.reasons[0] ?? "Qualifikationswarnung",
      className: "bg-accent-100 text-accent-800 dark:bg-accent-900/30 dark:text-accent-300",
    },
    blocked: {
      icon: "✗",
      label: status.reasons[0] ?? "Qualifikation fehlt",
      className: "bg-error-100 text-error-800 dark:bg-error-900/30 dark:text-error-300",
    },
  };

  const { icon, label, className } = config[status.status];

  return (
    <span
<<<<<<< HEAD
=======
      // biome-ignore lint/a11y/useSemanticElements: badge span with status role for accessibility
      role="status"
>>>>>>> develop
      aria-label={label}
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${className}`}
    >
      <span aria-hidden="true">{icon}</span>
      {!compact && <span>{label}</span>}
    </span>
  );
};
