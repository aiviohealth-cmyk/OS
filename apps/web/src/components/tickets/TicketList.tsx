"use client";

import type { Ticket, TicketFilter } from "@/lib/types/tickets";
import { TicketTableRow } from "./TicketTableRow";
import { TicketMobileRow } from "./TicketMobileRow";
import { Search, ArrowUpDown, Plus, TicketIcon } from "lucide-react";
import { useState } from "react";

interface TicketListProps {
  tickets: Ticket[];
  filters: TicketFilter[];
  activeFilter: string;
  onFilterChange: (id: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeTicketId: string | null;
  onTicketSelect: (id: string) => void;
  onCreateTicket: () => void;
}

export function TicketList({
  tickets,
  filters,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  activeTicketId,
  onTicketSelect,
  onCreateTicket,
}: TicketListProps) {
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  return (
    <div className="space-y-4">
      {/* Filter & Action Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap max-md:flex-col max-md:items-stretch">
        {/* Left: Filter Pills (Desktop) / Dropdown (Mobile) */}
        <div className="flex items-center gap-2 max-md:hidden">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={`h-7 rounded-full px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                activeFilter === f.id
                  ? "bg-[#0A0A0F] text-white"
                  : "bg-white border border-[#D1D5DB] text-[#374151] hover:bg-[#F5F7FA]"
              }`}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>

        {/* Mobile Filter Dropdown */}
        <div className="hidden max-md:block relative">
          <button
            type="button"
            onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
            className="h-7 rounded-full px-2.5 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] flex items-center gap-2"
          >
            {filters.find((f) => f.id === activeFilter)?.label ?? "Alle Tickets"}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {filterDropdownOpen && (
            <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-[#E5E7EB] rounded-lg shadow-lg z-30 py-1">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    onFilterChange(f.id);
                    setFilterDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-[13px] hover:bg-[#F5F7FA] ${
                    activeFilter === f.id
                      ? "bg-[#F5F7FA] font-semibold text-[#0A0A0F]"
                      : "text-[#374151]"
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Search, Sort, Create */}
        <div className="flex items-center gap-2 max-md:w-full">
          <div className="relative max-md:flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              placeholder="Suchen"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-[150px] max-md:w-full h-9 pl-8 pr-3 text-[13px] border border-[#D1D5DB] rounded-[6px] bg-white text-[#0A0A0F] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)] focus:border-[#0A0A0F]"
            />
          </div>
          <button
            type="button"
            className="h-7 px-2.5 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] flex items-center gap-1.5 hover:bg-[#F5F7FA] transition-colors whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span className="max-md:hidden">Offen seit</span>
          </button>
          <button
            type="button"
            onClick={onCreateTicket}
            className="h-7 px-2.5 text-[13px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center gap-1.5 hover:bg-[#1A1A2E] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ticket</span>
          </button>
        </div>
      </div>

      {/* Ticket Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-[10px] overflow-hidden">
        {/* Desktop Header */}
        <div className="hidden md:grid grid-cols-[1fr_104px_88px_140px_36px] gap-4 px-5 py-2 text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-[0.06em] border-b border-[#F3F4F6]">
          <span>Ticket</span>
          <span>Kategorie</span>
          <span>Offen seit</span>
          <span>Zuständig</span>
          <span />
        </div>

        {/* Desktop Rows */}
        <div className="hidden md:block">
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <TicketIcon className="w-12 h-12 text-[#9CA3AF] mb-4" />
              <p className="text-[14px] font-medium text-[#374151]">Keine Tickets gefunden</p>
              <p className="text-[13px] text-[#6B7280] mt-1">
                Passen Sie die Filter an oder legen Sie ein neues Ticket an.
              </p>
            </div>
          ) : (
            tickets.map((ticket) => (
              <TicketTableRow
                key={ticket.id}
                ticket={ticket}
                selected={ticket.id === activeTicketId}
                onSelect={() => onTicketSelect(ticket.id)}
              />
            ))
          )}
        </div>

        {/* Mobile Rows */}
        <div className="md:hidden">
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <TicketIcon className="w-10 h-10 text-[#9CA3AF] mb-3" />
              <p className="text-[14px] font-medium text-[#374151]">Keine Tickets</p>
            </div>
          ) : (
            tickets.map((ticket) => (
              <TicketMobileRow
                key={ticket.id}
                ticket={ticket}
                onSelect={() => onTicketSelect(ticket.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
