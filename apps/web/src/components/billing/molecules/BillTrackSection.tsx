"use client";

import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

export interface BillTrackSectionProps {
  title?: string;
  children?: React.ReactNode;
  className?: string;
}

export interface BillTrackToggleProps {
  type: "standard" | "s45b" | "sapv" | "aki";
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  compact?: boolean;
}

const BILL_TRACK_CONFIG: Record<
  BillTrackToggleProps["type"],
  { label: string; description: string; color: string }
> = {
  standard: {
    label: "Standard",
    description: "Reguläre Leistungen",
    color: "bg-gray-500",
  },
  s45b: {
    label: "§45b",
    description: "Betreuungsleistungen",
    color: "bg-purple-500",
  },
  sapv: {
    label: "SAPV",
    description: "Spezialisierte Palliativversorgung",
    color: "bg-red-500",
  },
  aki: {
    label: "AKI",
    description: "Akutklinische Infrastruktur",
    color: "bg-orange-500",
  },
};

export function BillTrackSection({ title, children, className = "" }: BillTrackSectionProps) {
  return (
    <div className={`border border-gray-200 rounded-lg p-4 ${className ?? ""}`}>
      {title && <h3 className="text-sm font-semibold text-gray-900 mb-3">{title}</h3>}
      {children}
    </div>
  );
}

export function BillTrackToggle({
  type,
  enabled,
  onToggle,
  compact = false,
}: BillTrackToggleProps) {
  const config = BILL_TRACK_CONFIG[type];

  return (
    <div className={`flex items-center gap-2 ${compact ? "" : "flex-col"}`}>
      <ToggleSwitch
        checked={enabled}
        onCheckedChange={onToggle}
        className={compact ? "scale-90" : ""}
      />
      {!compact && (
        <div className="flex flex-col">
          <span className="text-xs font-medium text-gray-700">{config.label}</span>
          <span className="text-xs text-gray-400">{config.description}</span>
        </div>
      )}
      {compact && <span className="text-xs font-medium text-gray-700">{config.label}</span>}
    </div>
  );
}

export function BillTrackBadge({ type }: { type: BillTrackToggleProps["type"] }) {
  const config = BILL_TRACK_CONFIG[type];

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium text-white ${config.color}`}
    >
      {config.label}
    </span>
  );
}

export const BILL_TRACKS = BILL_TRACK_CONFIG;
