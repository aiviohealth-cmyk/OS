"use client";

import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { ROLES } from "@/lib/auth";

export interface SubNavSegment {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  disabled?: boolean;
  disabledTooltip?: string;
}

interface SubNavProps {
  segments: SubNavSegment[];
  active: string;
  onSelect: (id: string) => void;
  role?: string;
}

export function SubNav({ segments, active, onSelect, role }: SubNavProps) {
  const isPFK =
    role === ROLES.VERSORGUNG || role === "VRS" || role === "PFK" || role === "caregiver";
  const PFK_LOCKED_IDS = new Set(["overview", "knowledge", "settings"]);

  return (
    <div className="w-full overflow-x-auto no-scrollbar touch-pan-x">
      {/* Desktop/Tablet: full labels */}
      <div
        className="hidden md:inline-flex p-[3px] rounded-[8px] bg-[#F3F4F6] gap-0"
        role="tablist"
        aria-label="Bereiche"
      >
        {segments.map((seg) => {
          const isActive = seg.id === active;
          const isLockedForPFK = isPFK && PFK_LOCKED_IDS.has(seg.id);
          const isDisabled = seg.disabled || isLockedForPFK;

          return (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-disabled={isDisabled}
              disabled={isDisabled}
              onClick={() => onSelect(seg.id)}
              className={`
              relative inline-flex items-center gap-2 h-[34px] px-[14px] rounded-[6px] text-[13px] font-medium
              transition-all duration-150
              ${isActive ? "bg-white text-[#0A0A0F] shadow-sm font-semibold" : "text-[#374151] hover:text-[#0A0A0F]"}
              ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
              focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)]
            `}
            >
              {seg.icon && (
                <span className="w-4 h-4 flex items-center justify-center shrink-0">
                  {seg.icon}
                </span>
              )}
              <span>{seg.label}</span>
              {seg.count !== undefined && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-[5px] rounded-full bg-[#0A0A0F] text-white text-[11px] font-semibold tabular-nums">
                  {seg.count}
                </span>
              )}
              {(seg.disabled || isLockedForPFK) && (
                <span
                  className="w-3 h-3 text-[#9CA3AF] shrink-0"
                  title={seg.disabledTooltip ?? "Nur Geschäftsführung und Pflegedienstleitung"}
                >
                  <Lock className="w-3 h-3" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile: icon-only */}
      <div
        className="md:hidden inline-flex p-[3px] rounded-[8px] bg-[#F3F4F6] gap-0"
        role="tablist"
        aria-label="Bereiche"
      >
        {segments.map((seg) => {
          const isActive = seg.id === active;
          const isLockedForPFK = isPFK && PFK_LOCKED_IDS.has(seg.id);
          const isDisabled = seg.disabled || isLockedForPFK;

          return (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-disabled={isDisabled}
              aria-label={seg.label}
              disabled={isDisabled}
              onClick={() => onSelect(seg.id)}
              className={`
              relative inline-flex items-center justify-center w-[44px] h-[44px] rounded-[6px]
              transition-all duration-150
              ${isActive ? "bg-white text-[#0A0A0F] shadow-sm" : "text-[#374151] hover:text-[#0A0A0F]"}
              ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
              focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)]
            `}
            >
              <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
                {seg.icon}
                {seg.count !== undefined && (
                  <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[16px] h-[16px] px-[3px] rounded-full bg-[#0A0A0F] text-white text-[10px] font-semibold tabular-nums leading-none">
                    {seg.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
