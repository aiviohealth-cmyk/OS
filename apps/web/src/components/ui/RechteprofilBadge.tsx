interface RechteprofilBadgeProps {
  role: "GF" | "PDL" | "PFK" | "PHK" | "VW";
  size?: "sm" | "md";
  className?: string;
}

export function RechteprofilBadge({ role, size = "md", className = "" }: RechteprofilBadgeProps) {
  const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm";

  return (
    <div
      className={`${sizeClasses} inline-flex items-center justify-center font-bold rounded border-2 border-brand-ink text-brand-ink ${className ?? ""}`}
      title={getRoleLabel(role)}
      aria-label={role}
    >
      {role}
    </div>
  );
}

function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    GF: "Geschäftsführung",
    PDL: "Pflegedienstleitung",
    PFK: "Pflegefachkraft",
    PHK: "Pflegehilfskraft",
    VW: "Verwaltung",
  };
  return labels[role] || role;
}
