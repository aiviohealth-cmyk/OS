"use client";

import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/atoms/Button";

interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

interface TelephoneEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
}

export function TelephoneEmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: TelephoneEmptyStateProps) {
  return (
    <div
      className="max-w-[460px] mx-auto mt-12 p-6 rounded-[10px] border border-[#E5E7EB] bg-white text-center"
      role="status"
    >
      <div className="flex justify-center mb-4">
        <div className="w-8 h-8 flex items-center justify-center">
          <Icon className="w-8 h-8 text-[#9CA3AF]" aria-hidden="true" />
        </div>
      </div>
      <h3 className="text-[16px] font-semibold text-[#0A0A0F] mb-1">{title}</h3>
      <p className="text-[13px] leading-[1.45] text-[#374151] max-w-sm mx-auto">{description}</p>
      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          {primaryAction && (
            <Button
              size="sm"
              variant={primaryAction.variant === "secondary" ? "secondary" : "primary"}
              onClick={primaryAction.onClick}
              className="h-[28px] text-[13px]"
            >
              {primaryAction.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              size="sm"
              variant={secondaryAction.variant === "primary" ? "primary" : "secondary"}
              onClick={secondaryAction.onClick}
              className="h-[28px] text-[13px]"
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
