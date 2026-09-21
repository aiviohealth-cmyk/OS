"use client";

import { Clock, ChevronRight, ArrowRight } from "lucide-react";

interface OpenTicketsTableProps {
  className?: string;
}

const OPEN_TICKETS = [
  {
    id: "#2038",
    caller: "Dr. Weber",
    subject: "Verordnung läuft aus",
    category: "Rückruf",
    age: "2 Std.",
    assignee: { type: "ai", name: "KI Mira" },
  },
  {
    id: "#2037",
    caller: "Elisabeth M.",
    subject: "Frage zum Einsatzplan",
    category: "Termin",
    age: "4 Std.",
    assignee: { type: "staff", name: "Anna Schmidt", initials: "AS" },
  },
  {
    id: "#2036",
    caller: "AOK Rheinland",
    subject: "Kostenübernahme",
    category: "Abrechnung",
    age: "6 Std.",
    assignee: { type: "ai", name: "KI Mira" },
  },
  {
    id: "#2035",
    caller: "St. Anna Pflege",
    subject: "Neue Vereinbarung",
    category: "Rückruf",
    age: "1 Tag",
    assignee: { type: "staff", name: "Tom Berger", initials: "TB" },
  },
];

export function OpenTicketsTable({ className = "" }: OpenTicketsTableProps) {
  return (
    <div
      className={`rounded-[10px] border border-[#E5E7EB] bg-white overflow-hidden ${className ?? ""}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-[16px_20px] border-b border-[#F3F4F6]">
        <div>
          <h3 className="text-[16px] font-semibold text-[#0A0A0F]">Offene Tickets</h3>
          <p className="text-[13px] text-[#6B7280]">Die 5 mit der längsten Bearbeitungszeit</p>
        </div>
        <button
          type="button"
          className="
            inline-flex items-center gap-1 h-[28px] px-2 rounded-lg
            text-[13px] font-medium text-[#6B7280]
            hover:bg-[#F5F7FA] transition-colors
            focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
          "
          aria-label="Alle 12 Tickets anzeigen"
        >
          Alle 12 Tickets
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Table Header (Desktop) */}
      <div className="hidden md:grid grid-cols-[1fr_88px_170px_36px] gap-4 px-5 py-[8px] pb-[6px] border-b border-[#F3F4F6]">
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
          Ticket
        </span>
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
          Offen seit
        </span>
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
          Zuständig
        </span>
        <span />
      </div>

      {/* Ticket Rows */}
      {OPEN_TICKETS.map((ticket) => (
        <button
          key={ticket.id}
          type="button"
          className="
            w-full grid grid-cols-[1fr_88px_170px_36px] gap-4
            items-center px-5 h-[60px] border-t border-[#F3F4F6]
            hover:bg-[#F9FAFB] transition-colors text-left
            focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_3px_rgba(10,10,15,0.12)]
            max-md:grid-cols-[1fr_auto] max-md:gap-3 max-md:min-h-[68px] max-md:py-[10px]
          "
        >
          {/* Column 1: Subject + Subline */}
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#0A0A0F] truncate max-md:text-[15px]">
              {ticket.subject}
            </p>
            <p className="text-[12px] text-[#6B7280] truncate">
              {ticket.caller} &middot; {ticket.category}
            </p>
          </div>

          {/* Column 2: Age */}
          <span className="text-[13px] font-medium text-[#0A0A0F] tabular-nums max-md:hidden">
            <Clock size={14} className="inline mr-1 -mt-0.5 text-[#9CA3AF]" />
            {ticket.age}
          </span>

          {/* Column 3: Assignee */}
          <div className="flex items-center gap-2 max-md:hidden">
            {ticket.assignee.type === "ai" ? (
              <>
                <span className="flex-shrink-0 w-[3px] h-[18px] rounded-[2px] bg-[--ai-gradient]" />
                <span className="text-[13px] text-[#0A0A0F]">{ticket.assignee.name}</span>
              </>
            ) : (
              <>
                <div className="flex items-center justify-center w-[24px] h-[24px] rounded-full bg-[#F3F4F6] text-[11px] font-semibold text-[#6B7280] flex-shrink-0">
                  {ticket.assignee.initials}
                </div>
                <span className="text-[13px] text-[#0A0A0F]">{ticket.assignee.name}</span>
              </>
            )}
          </div>

          {/* Column 4: Action */}
          <div className="flex items-center justify-end max-md:hidden">
            <div
              className="
                flex items-center justify-center
                w-[36px] h-[36px] rounded-lg
                text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F5F7FA] transition-colors
                focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
              "
              aria-label="Ticket öffnen"
            >
              <ChevronRight size={16} />
            </div>
          </div>

          {/* Mobile row */}
          <div className="md:hidden flex items-center gap-2">
            <span className="text-[13px] text-[#6B7280]">{ticket.age}</span>
            <ChevronRight size={14} className="text-[#9CA3AF]" />
          </div>
        </button>
      ))}
    </div>
  );
}
