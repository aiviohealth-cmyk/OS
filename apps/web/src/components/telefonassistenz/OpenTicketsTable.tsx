"use client";

import { Clock, MoreHorizontal, ChevronRight } from "lucide-react";

interface OpenTicketsTableProps {
  className?: string;
}

const OPEN_TICKETS = [
  { id: "#2038", caller: "Dr. Weber", age: "2 Std.", avatar: "DW" },
  { id: "#2037", caller: "Elisabeth M.", age: "4 Std.", avatar: "EM" },
  { id: "#2036", caller: "AOK Rheinland", age: "6 Std.", avatar: "AR" },
  { id: "#2035", caller: "St. Anna Pflege", age: "1 Tag", avatar: "SA" },
];

export function OpenTicketsTable({ className = "" }: OpenTicketsTableProps) {
  return (
    <div
      className={`rounded-[10px] border border-[#E5E7EB] bg-white overflow-hidden ${className ?? ""}`}
    >
      <div className="flex items-center justify-between px-5 py-[14px] border-b border-[#F3F4F6]">
        <h3 className="text-[16px] font-semibold text-[#0A0A0F]">Offene Tickets</h3>
        <span className="text-[13px] text-[#6B7280]">12 offen</span>
      </div>

      {/* Table Header (Desktop) */}
      <div className="hidden md:grid grid-cols-[1fr_88px_170px_36px] gap-4 px-5 py-[10px] pb-2 border-b border-[#F3F4F6]">
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#6B7280]">
          Anrufer
        </span>
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#6B7280]">
          Alter
        </span>
        <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#6B7280]">
          Ticket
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
            items-center px-5 min-h-[60px] border-b border-[#F3F4F6]
            hover:bg-[#F9FAFB] transition-colors text-left
            focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_3px_rgba(10,10,15,0.12)]
            max-md:grid-cols-[1fr_auto] max-md:gap-3 max-md:min-h-[68px] max-md:py-[10px]
          "
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-[32px] h-[32px] rounded-full bg-[#F3F4F6] text-[12px] font-semibold text-[#6B7280] flex-shrink-0 max-md:w-[36px] max-md:h-[36px]">
              {ticket.avatar}
            </div>
            <span className="text-[14px] font-semibold text-[#0A0A0F] max-md:text-[15px]">
              {ticket.caller}
            </span>
          </div>

          <span className="text-[12px] text-[#6B7280] tabular-nums max-md:hidden">
            <Clock size={12} className="inline mr-1 -mt-0.5 text-[#9CA3AF]" />
            {ticket.age}
          </span>

          <span className="text-[12px] text-[#6B7280] tabular-nums max-md:hidden">{ticket.id}</span>

          <div className="flex items-center justify-end max-md:hidden">
            <button
              type="button"
              className="
                flex items-center justify-center
                w-[36px] h-[36px] rounded-lg
                text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F5F7FA] transition-colors
                focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
              "
              aria-label="Aktionen"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <span className="text-[12px] text-[#6B7280]">{ticket.age}</span>
            <span className="text-[12px] text-[#6B7280]">{ticket.id}</span>
            <ChevronRight size={14} className="text-[#9CA3AF]" />
          </div>
        </button>
      ))}
    </div>
  );
}
