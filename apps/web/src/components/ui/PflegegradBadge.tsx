import type React from "react";

interface PflegegradBadgeProps {
  /** Pflegegrad value: "PG1", "PG2", "PG3", "PG4", "PG5" or "1", "2", "3", "4", "5" */
  pflegeGrad: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const PG_COLOR_TOKEN: Record<number, string> = {
  1: "var(--pg-1)",
  2: "var(--pg-2)",
  3: "var(--pg-3)",
  4: "var(--pg-4)",
  5: "var(--pg-5)",
};

/**
 * PflegegradBadge - Square mini-box with Roman numerals (I-V)
 * Brand Guide v1.0.12 Kap. 02 Hebel 4: grade-specific color per PG level
 */
export function PflegegradBadge({ pflegeGrad, size = "md", className = "" }: PflegegradBadgeProps) {
  // Extract numeric value from "PG1", "PG2", etc. or just "1", "2", etc.
  const numeric = Number.parseInt(pflegeGrad?.toString().replace(/PG/i, "") || "0");
  const roman = toRoman(numeric);

  if (!roman) return null;

  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-9 h-9 text-sm",
    lg: "w-10 h-10 text-base",
  };

  const bgColor = PG_COLOR_TOKEN[numeric] ?? "var(--pg-3)";

  return (
    <span
      className={`inline-flex items-center justify-center font-bold rounded-md text-white ${sizeClasses[size]} ${className}`}
      style={{ backgroundColor: bgColor }}
      aria-label={`Pflegegrad ${roman}`}
      title={`Pflegegrad ${roman}`}
    >
      {roman}
    </span>
  );
}

/**
 * Convert Arabic to Roman numerals (1-5)
 */
function toRoman(num: number): string {
  const romanMap: Record<number, string> = {
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
  };
  return romanMap[num] || "";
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
