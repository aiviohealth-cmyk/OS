"use client";

import type { Ticket } from "@/lib/types/tickets";
import { ChevronRight, Clock, AlertTriangle } from "lucide-react";
import { CategoryDot } from "./CategoryDot";
import { AssigneeBadge } from "./AssigneeBadge";
import { getUrgencyInfo, getElapsedText } from "./ticket-helpers";

interface TicketTableRowProps {
  ticket: Ticket;
  selected: boolean;
  onSelect: () => void;
}

export function TicketTableRow({ ticket, selected, onSelect }: TicketTableRowProps) {
  const urgency = getUrgencyInfo(ticket);

  return (
    <div
      className={`grid grid-cols-[1fr_104px_88px_140px_36px] gap-4 px-5 items-center border-t border-[#F3F4F6] cursor-pointer transition-colors hover:bg-[#F9FAFB] ${
        selected ? "bg-[#F5F7FA] border-l-2 border-l-[#0A0A0F]" : "border-l-2 border-l-transparent"
      }`}
      style={{ height: "60px" }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-selected={selected}
    >
      {/* Ticket Column */}
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-[#0A0A0F] truncate">{ticket.title}</div>
        <div className="text-[12px] text-[#6B7280] truncate">
          {ticket.caller} ·{" "}
          {new Date(ticket.createdAt).toLocaleString("de-DE", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>

      {/* Category Column */}
      <div className="flex items-center gap-1.5 min-w-0">
        <CategoryDot category={ticket.category} />
        <span
          className={`text-[13px] text-[#374151] truncate ${
            ticket.category === "notfall"
              ? "font-semibold text-[#B91C1C] flex items-center gap-1"
              : ""
          }`}
        >
          {ticket.category === "notfall" && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          {categoryLabel(ticket.category)}
        </span>
      </div>

      {/* Open Since / Urgency Column */}
      <div className={`flex items-center gap-1 text-[13px] font-medium ${urgency.color}`}>
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{getElapsedText(ticket.createdAt)}</span>
      </div>

      {/* Assignee Column */}
      <div className="min-w-0">
        <AssigneeBadge assignee={ticket.assignee} />
      </div>

      {/* Action Column */}
      <div className="flex justify-end">
        <button
          type="button"
          className="w-9 h-9 flex items-center justify-center rounded-[6px] text-[#9CA3AF] hover:bg-[#F5F7FA] hover:text-[#374151] transition-colors"
          aria-label="Detail öffnen"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function categoryLabel(category: string): string {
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
