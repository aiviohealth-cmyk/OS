"use client";

import { X } from "lucide-react";
import { AiStripFill } from "./AiStrip";

interface AiCardProps {
  title: string;
  description: string;
  ctaLabel: string;
  onCtaClick: () => void;
  onDismiss: () => void;
}

export function AiCard({ title, description, ctaLabel, onCtaClick, onDismiss }: AiCardProps) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[14px] pr-[20px] pl-[16px] flex gap-[14px] items-stretch">
      <AiStripFill />
      <div className="flex-1 min-w-0 flex items-center gap-[16px]">
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-[600] text-[#0A0A0F] leading-[1.3]">{title}</div>
          <div className="text-[13px] text-[#374151] leading-[1.45] mt-[2px]">{description}</div>
        </div>
        <div className="flex items-center gap-[12px] flex-none">
          <button
            type="button"
            onClick={onCtaClick}
            className="inline-flex items-center justify-center h-[28px] mobile:h-[32px] px-3 text-[13px] font-medium rounded-md bg-[var(--brand-ink)] text-white hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
          >
            {ctaLabel}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Schließen"
            className="inline-flex items-center justify-center w-[36px] mobile:w-[44px] h-[36px] mobile:h-[44px] rounded-md text-[#6B7280] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
