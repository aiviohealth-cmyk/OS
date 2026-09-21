"use client";

import { X } from "lucide-react";

interface AiHintCardProps {
  variant: "questions" | "whatsapp";
  title: string;
  ctaLabel: string;
  onCta: () => void;
  onDismiss: () => void;
}

export function AiHintCard({ variant, title, ctaLabel, onCta, onDismiss }: AiHintCardProps) {
  return (
    <div className="relative flex items-center gap-3 rounded-[10px] border border-[#E5E7EB] bg-white p-[14px_20px_14px_16px] max-md:p-[12px_16px]">
      {/* AiStrip */}
      <span className="flex-shrink-0 w-[3px] h-[18px] rounded-[2px] bg-[--ai-gradient]" />

      {/* Content */}
      <p className="flex-1 text-[13px] leading-[1.45] text-[#374151]">{title}</p>

      {/* CTA */}
      <button
        type="button"
        onClick={onCta}
        className={`
          flex-shrink-0 inline-flex items-center justify-center
          h-[28px] px-3 rounded-lg text-[13px] font-semibold
          bg-[#0A0A0F] text-white
          hover:bg-[#1A1A2E] transition-colors
          focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
        `}
      >
        {ctaLabel}
      </button>

      {/* Dismiss X */}
      <button
        type="button"
        onClick={onDismiss}
        className="
          flex-shrink-0 flex items-center justify-center
          w-[28px] h-[28px] rounded-lg
          text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F5F7FA] transition-colors
          focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
        "
        aria-label="Schließen"
      >
        <X size={14} />
      </button>
    </div>
  );
}
