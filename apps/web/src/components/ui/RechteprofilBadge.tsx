interface RechteprofilBadgeProps {
  role: "GF" | "PDL" | "PFK" | "PHK" | "VW";
  size?: "sm" | "md";
  className?: string;
}

export function RechteprofilBadge({ role, size = "md", className = "" }: RechteprofilBadgeProps) {
  const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm";

  const getRoleStyle = () => {
    switch (role) {
      case "GF":
        return {
          backgroundColor: "var(--brand-slate)",
          color: "#fff",
          borderColor: "var(--brand-slate)",
        };
      case "PDL":
        return {
          backgroundColor: "var(--brand-ink)",
          color: "#fff",
          borderColor: "var(--brand-ink)",
        };
      case "PFK":
      case "PHK":
      case "VW":
        return {
          backgroundColor: "var(--gray-700)",
          color: "#fff",
          borderColor: "var(--gray-700)",
        };
      default:
        return {
          backgroundColor: "transparent",
          color: "var(--brand-ink)",
          borderColor: "var(--brand-ink)",
        };
    }
  };

  const roleStyle = getRoleStyle();

  return (
    <div
      className={`${sizeClasses} inline-flex items-center justify-center font-bold rounded border-2 ${className}`}
      style={{
        backgroundColor: roleStyle.backgroundColor,
        color: roleStyle.color,
        borderColor: roleStyle.borderColor,
      }}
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
