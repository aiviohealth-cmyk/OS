"use client";

import type { Ticket } from "@/lib/types/tickets";
import { ChevronRight, Clock, AlertTriangle } from "lucide-react";
import { CategoryDot } from "./CategoryDot";
import { AssigneeBadge } from "./AssigneeBadge";
import { getUrgencyInfo, getElapsedText } from "./ticket-helpers";

interface TicketMobileRowProps {
  ticket: Ticket;
  onSelect: () => void;
}

export function TicketMobileRow({ ticket, onSelect }: TicketMobileRowProps) {
  const urgency = getUrgencyInfo(ticket);

  return (
    <div
      className="flex items-start justify-between gap-3 px-4 py-[10px] border-t border-[#F3F4F6] cursor-pointer active:bg-[#F5F7FA] transition-colors min-h-[68px]"
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold text-[#0A0A0F] truncate mb-0.5">
          {ticket.title}
        </div>
        <div className="flex items-center gap-2 text-[13px] text-[#6B7280]">
          <CategoryDot category={ticket.category} />
          <span
            className={`truncate ${
              ticket.category === "notfall"
                ? "font-semibold text-[#B91C1C] flex items-center gap-1"
                : ""
            }`}
          >
            {ticket.category === "notfall" && <AlertTriangle className="w-3 h-3 shrink-0 inline" />}
            {categoryLabel(ticket.category)}
          </span>
          <span className="w-1 h-1 rounded-full bg-[#D1D5DB]" />
          <span className={`flex items-center gap-0.5 font-medium ${urgency.color}`}>
            <Clock className="w-3 h-3" />
            {getElapsedText(ticket.createdAt)}
          </span>
        </div>
        <div className="mt-1">
          <AssigneeBadge assignee={ticket.assignee} />
        </div>
      </div>
      <button
        type="button"
        className="w-9 h-9 flex items-center justify-center shrink-0 text-[#9CA3AF] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
        aria-label="Detail öffnen"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}

function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    rueckruf: "Rückruf",
    verordnung: "Verordnung",
    termin: "Termin",
    abrechnung: "Abrechnung",
    krankmeldung: "Krankmeldung",
    sonstiges: "Sonstiges",
    notfall: "Notfall",
  };
  return labels[category] ?? category;
}
