"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle } from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type Qualification =
  | "lg2"
  | "fachkraft"
  | "hilfskraft"
  | "betreuung"
  | "hauswirtschaft"
  | "verwaltung";

type Size = "dot" | "pill" | "full";

type QPillProps = {
  qualification: Qualification;
  size: Size;
  title?: string;
};

// "sm" and "md" are legacy aliases: sm→dot, md→pill
type QPillDisplaySize = Size | "sm" | "md";

type QPillDisplayProps = {
  requiredQualification?: Qualification;
  providedQualification?: Qualification;
  size?: QPillDisplaySize;
};

// ─── SgbBadge ──────────────────────────────────────────────────────────────────

interface SgbBadgeProps {
  type: "XI" | "V";
  variant?: "filled" | "outline";
  size?: "sm" | "md";
  className?: string;
}

export function SgbBadge({
  type,
  variant = "outline",
  size = "md",
  className = "",
}: SgbBadgeProps) {
  const isXi = type === "XI";
  const token = isXi ? "--lg-sgb11" : "--lg-sgb5";
  const sizeClasses = size === "sm" ? "text-xs px-1.5 py-0.5" : "text-sm px-2 py-1";

  if (variant === "outline") {
    return (
      <span
        className={`${sizeClasses} rounded-full font-medium border inline-flex items-center gap-1 ${className}`}
        style={{ borderColor: `var(${token})`, color: `var(${token})` }}
      >
        <span className="font-semibold">§</span>
        <span>SGB {type}</span>
      </span>
    );
  }

  return (
    <span
      className={`${sizeClasses} rounded-full font-medium inline-flex items-center gap-1 ${className}`}
      style={{ backgroundColor: `var(${token}-tint, rgba(0,0,0,0.1))`, color: `var(${token})` }}
    >
      <span className="font-semibold">§</span>
      <span>SGB {type}</span>
    </span>
  );
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const Q_LABELS = {
  lg2: "LG2",
  fachkraft: "PFK",
  hilfskraft: "PHK",
  betreuung: "BE",
  hauswirtschaft: "HW",
  verwaltung: "VW",
} as const;

const Q_COLORS = {
  lg2: "var(--q-lg2)",
  fachkraft: "var(--q-fachkraft)",
  hilfskraft: "var(--q-hilfskraft)",
  betreuung: "var(--q-betreuung)",
  hauswirtschaft: "var(--q-hauswirtschaft)",
  verwaltung: "var(--q-verwaltung)",
} as const;

// ─── QPill Component ───────────────────────────────────────────────────────────

export const QPill: React.FC<QPillProps> = ({ qualification, size, title }) => {
  const color = Q_COLORS[qualification];
  const label = Q_LABELS[qualification];

  if (size === "dot") {
    return (
      <span className="inline-flex items-center gap-1.5" aria-label={label} title={title}>
        <span
          className="inline-block rounded-full"
          style={{
            backgroundColor: color,
            width: "10px",
            height: "10px",
            boxShadow: "0 0 0 1px white",
          }}
        />
        <span className="text-xs text-gray-500 dark:text-gray-400">benötigt</span>
      </span>
    );
  }

  if (size === "pill") {
    return (
      <span
        className="inline-flex items-center px-2 py-1 rounded text-[10px] font-medium uppercase"
        style={{
          backgroundColor: `${color}21`, // 13% tint
          color: color,
        }}
        aria-label={label}
        title={title}
      >
        {label}
      </span>
    );
  }

  // size === "full"
  return (
    <span
      className="inline-flex items-center px-3 py-1.5 rounded font-semibold"
      style={{
        backgroundColor: `${color}21`,
        color: color,
      }}
      aria-label={label}
      title={title}
    >
      {label} ·{" "}
      {qualification === "lg2"
        ? "Leitende Pflegefachkraft"
        : qualification === "fachkraft"
          ? "Pflegefachkraft"
          : qualification === "hilfskraft"
            ? "Pflegehilfskraft"
            : qualification === "betreuung"
              ? "Betreuungskraft"
              : qualification === "hauswirtschaft"
                ? "Haushaltshilfe"
                : "Verwaltung"}
    </span>
  );
};

// ─── QPillDisplay Component ────────────────────────────────────────────────────

export const QPillDisplay: React.FC<QPillDisplayProps> = ({
  requiredQualification,
  providedQualification,
  size = "dot",
}) => {
  // Map legacy size aliases
  const resolvedSize: Size = size === "sm" ? "dot" : size === "md" ? "pill" : size;

  // No qualifications to display
  if (!requiredQualification && !providedQualification) {
    return null;
  }

  // Only required
  if (requiredQualification && !providedQualification) {
    return (
      <div className="flex items-center gap-1.5">
        <span
          className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold"
          style={{
            backgroundColor: "var(--color-danger)",
            color: "var(--white)",
          }}
          title="Qualifikation fehlt"
        >
          {Q_LABELS[requiredQualification]}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">fehlt</span>
      </div>
    );
  }

  // Only provided (unexpected case)
  if (!requiredQualification && providedQualification) {
    return (
      <div className="flex items-center gap-1.5">
        <span
          className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold"
          style={{
            backgroundColor: "var(--color-success)",
            color: "var(--white)",
          }}
          title="Qualifikation vorhanden"
        >
          {Q_LABELS[providedQualification]}
        </span>
      </div>
    );
  }

  // Both provided and required — TypeScript narrowing requires explicit guard
  if (requiredQualification && providedQualification) {
    if (requiredQualification === providedQualification) {
      return (
        <div className="flex items-center gap-1.5">
          <QPill
            qualification={providedQualification}
            size={resolvedSize}
            title="Qualifikation erfüllt"
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">✓ erfüllt</span>
        </div>
      );
    }

    // Mismatch
    return (
      <div className="flex items-center gap-1.5">
        <AlertTriangle className="w-4 h-4 text-[var(--color-warning)]" />
        <span
          className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold"
          style={{
            backgroundColor: "var(--color-danger)",
            color: "var(--white)",
          }}
          title="Erforderliche Qualifikation fehlt"
        >
          {Q_LABELS[requiredQualification]}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">≠</span>
        <span
          className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold"
          style={{
            backgroundColor: "var(--color-warning)",
            color: "var(--white)",
          }}
          title="Vorhandene Qualifikation"
        >
          {Q_LABELS[providedQualification]}
        </span>
      </div>
    );
  }

  return null;
};
