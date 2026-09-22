"use client";

import { TicketIcon, Check, Pencil, X } from "lucide-react";

interface TicketSuggestionCardProps {
  title: string;
  description: string;
  onCreate: () => void;
  onCustomize: () => void;
  onDismiss: () => void;
}

export function TicketSuggestionCard({
  title,
  description,
  onCreate,
  onCustomize,
  onDismiss,
}: TicketSuggestionCardProps) {
  return (
    <div className="p-3 bg-white border border-[#E5E7EB] rounded-[12px] shadow-sm">
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-[8px] bg-[#F3F4F6] flex items-center justify-center shrink-0">
          <TicketIcon className="w-5 h-5 text-[#374151]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-[0.12em] mb-1">
            Vorgeschlagene Aktion
          </div>
          <div className="text-[14px] font-semibold text-[#0A0A0F]">{title}</div>
          <p className="text-[13px] text-[#6B7280] leading-[1.45] mt-1">{description}</p>

          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={onCreate}
              className="h-7 px-2.5 text-[12px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center gap-1.5 hover:bg-[#1A1A2E] transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Ticket anlegen
            </button>
            <button
              type="button"
              onClick={onCustomize}
              className="h-7 px-2.5 text-[12px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] flex items-center gap-1.5 hover:bg-[#F5F7FA] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Anpassen
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="h-7 w-7 flex items-center justify-center text-[#9CA3AF] hover:text-[#374151] transition-colors"
              aria-label="Verwerfen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
