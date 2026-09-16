interface RechteprofilBadgeProps {
  role: string;
  size?: "sm" | "md";
  className?: string;
}

const ROLE_LABELS: Record<string, string> = {
  GF: "Geschäftsführung",
  PDL: "Pflegedienstleitung",
  VRS: "Versorgung",
  VW: "Verwaltung",
};

export function RechteprofilBadge({ role, size = "md", className = "" }: RechteprofilBadgeProps) {
  const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm";
  const label = ROLE_LABELS[role] ?? role;

  return (
    <div
      className={`${sizeClasses} inline-flex items-center justify-center font-bold rounded border-2 border-brand-ink text-brand-ink ${className ?? ""}`}
      title={label}
      aria-label={role}
    >
      {role}
    </div>
  );
}
