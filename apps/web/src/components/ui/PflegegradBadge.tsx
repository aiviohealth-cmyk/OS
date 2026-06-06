import type React from "react";

interface PflegegradBadgeProps {
  /** Pflegegrad value: "PG1", "PG2", "PG3", "PG4", "PG5" or "1", "2", "3", "4", "5" */
  pflegeGrad: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * PflegegradBadge - Pill-shaped with PG1-PG5 text
 * Brand Guide v1.0.16 Kap. 02 Hebel 4: Pflegegrad must use PG1-PG5 format, tint background, dark text, 4mm radius, aria-label = "PG N"
 */
export function PflegegradBadge({ pflegeGrad, size = "md", className = "" }: PflegegradBadgeProps) {
  const numeric = Number.parseInt(pflegeGrad?.toString().replace(/PG/i, "") || "");

  if (!numeric || numeric < 1 || numeric > 5) return null;

  const sizeClasses = {
    sm: "h-6 text-xs",
    md: "h-9 text-sm",
    lg: "h-10 text-base",
  };

  return (
    <span
      className={`inline-flex items-center justify-center font-bold ${sizeClasses[size]} ${className}`}
      style={{
        backgroundColor: "var(--pg-badge)",
        color: "#374151",
        borderRadius: "4mm",
      }}
      aria-label={`PG${numeric}`}
      title={`PG${numeric}`}
    >
      PG{numeric}
    </span>
  );
}

/**
 * LeistungsgrundlagePill - Outline pill for SGB XI/V, Privat, etc.
 * Brand Guide v1.0.12 Kap. 02 Hebel 6
 */
export function LeistungsgrundlagePill({
  type,
  size = "md",
  className = "",
}: {
  type:
    | "sgb5_behandlungspflege"
    | "sgb11_grundpflege"
    | "sgb11_37_3"
    | "privat"
    | "beihilfe"
    | "selbstzahler";
  size?: "sm" | "md";
  className?: string;
}) {
  const config = getLeistungsgrundlageConfig(type);
  if (!config) return null;

  const sizeClasses = size === "sm" ? "text-xs px-1.5 py-0.5" : "text-sm px-2 py-1";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium border ${sizeClasses} ${className}`}
      style={{
        borderColor: config.color,
        color: config.color,
      }}
      aria-label={`${config.label}`}
      title={config.label}
    >
      <span className="font-semibold">{config.sigel}</span>
      <span>{config.text}</span>
    </span>
  );
}

function getLeistungsgrundlageConfig(
  type: string
): { color: string; label: string; text: string; sigel: string } | null {
  const map: Record<string, { color: string; label: string; text: string; sigel: string }> = {
    sgb11_grundpflege: {
      color: "var(--lg-sgb11)",
      label: "SGB XI Grundpflege",
      text: "SGB XI",
      sigel: "§",
    },
    sgb11_37_3: {
      color: "var(--lg-sgb11)",
      label: "SGB XI §37.3",
      text: "SGB XI",
      sigel: "§",
    },
    sgb5_behandlungspflege: {
      color: "var(--lg-sgb5)",
      label: "SGB V Behandlungspflege",
      text: "SGB V",
      sigel: "§",
    },
    privat: {
      color: "var(--lg-privat)",
      label: "Privat",
      text: "Privat",
      sigel: "€",
    },
    beihilfe: {
      color: "var(--lg-beihilfe)",
      label: "Beihilfe",
      text: "Beihilfe",
      sigel: "B",
    },
    selbstzahler: {
      color: "var(--lg-selbstzahler)",
      label: "Selbstzahler",
      text: "Selbstzahler",
      sigel: "S",
    },
  };

  return map[type] || null;
}
