"use client";

import { Clock, ChevronRight } from "lucide-react";
import { AiStrip } from "./AiStrip";

interface Ticket {
  id: number;
  subject: string;
  caller: string;
  category: string;
  age: string;
  ageColor: string;
  isAi: boolean;
  owner: string;
  ownerShort: string;
  ownerAvatar: string;
}

const TICKETS: Ticket[] = [
  {
    id: 2041,
    subject: "Verordnung nicht erhalten",
    caller: "Elisabeth Müller",
    category: "Abrechnung",
    age: "2 Tg 14 h",
    ageColor: "#D97706",
    isAi: false,
    owner: "Anna S.",
    ownerShort: "Anna S.",
    ownerAvatar: "AS",
  },
  {
    id: 2038,
    subject: "Fragen zur neuen Medikation",
    caller: "Dr. Weber",
    category: "Fachfrage",
    age: "1 Tg 9 h",
    ageColor: "#6B7280",
    isAi: false,
    owner: "Michael W.",
    ownerShort: "Michael W.",
    ownerAvatar: "MW",
  },
  {
    id: 2035,
    subject: "Terminänderung Pflegebesuch",
    caller: "Margot Fischer",
    category: "Termin",
    age: "23 h",
    ageColor: "#6B7280",
    isAi: true,
    owner: "KI Mira",
    ownerShort: "KI Mira",
    ownerAvatar: "",
  },
  {
    id: 2032,
    subject: "Rechnungskopie anfordern",
    caller: "Renate Schröder",
    category: "Abrechnung",
    age: "15 h",
    ageColor: "#6B7280",
    isAi: false,
    owner: "Julia K.",
    ownerShort: "Julia K.",
    ownerAvatar: "JK",
  },
  {
    id: 2029,
    subject: "Hilfe bei Antrag auf Verhinderungspflege",
    caller: "Petra Klein",
    category: "Sonstiges",
    age: "8 h",
    ageColor: "#6B7280",
    isAi: false,
    owner: "Anna S.",
    ownerShort: "Anna S.",
    ownerAvatar: "AS",
  },
];

function Avatar({ initials, size = 24 }: { initials: string; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-[#F5F7FA] text-[#0A0A0F] font-[500] flex-none"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </span>
  );
}

export function OffeneTickets() {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[10px] overflow-hidden">
      <div className="flex items-center justify-between p-[16px] pr-[20px] border-b border-[#F3F4F6]">
        <div>
          <div className="text-[16px] font-[600] text-[#0A0A0F]">Offene Tickets</div>
          <div className="text-[13px] text-[#6B7280] mt-[2px]">
            Die 5 mit der längsten Bearbeitungszeit
          </div>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1 h-[28px] px-2 text-[13px] font-[500] text-[#0A0A0F] hover:bg-[#F5F7FA] rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
        >
          Alle 12 Tickets
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="hidden mobile:block">
        {TICKETS.map((ticket) => (
          <div
            key={ticket.id}
            className="flex items-center gap-[12px] min-h-[64px] p-[10px_8px_10px_16px] border-t border-[#F3F4F6]"
          >
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-[600] text-[#0A0A0F] truncate">{ticket.subject}</div>
              <div className="flex items-center gap-[8px] text-[13px] text-[#6B7280] mt-[2px]">
                <span className="truncate">{ticket.caller}</span>
                <span>·</span>
                <span className="flex items-center gap-[6px] truncate">
                  {ticket.isAi ? <AiStrip /> : null}
                  {ticket.ownerShort}
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-[4px] text-[13px] tabular-nums whitespace-nowrap"
              style={{ color: ticket.ageColor }}
            >
              <Clock size={14} />
              {ticket.age}
            </div>
            <button
              type="button"
              aria-label="Ticket öffnen"
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md text-[#6B7280] hover:bg-[#F5F7FA] transition-colors flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        ))}
      </div>
      <div className="hidden mobile:block desktop:hidden tablet:block">
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_110px_90px_36px] gap-[12px] p-[10px_20px_8px] text-[11px] font-[600] tracking-[.06em] uppercase text-[#9CA3AF]">
          <span>Anliegen</span>
          <span>Kontakt</span>
          <span>Zuständig</span>
          <span className="text-right">Alter</span>
          <span />
        </div>
        {TICKETS.map((ticket) => (
          <div
            key={ticket.id}
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_110px_90px_36px] gap-[12px] items-center h-[60px] px-[20px] border-t border-[#F3F4F6]"
          >
            <div className="min-w-0">
              <div className="text-[14px] font-[600] text-[#0A0A0F] truncate">{ticket.subject}</div>
              <div className="text-[12px] text-[#6B7280] truncate">
                {ticket.caller} · {ticket.category}
              </div>
            </div>
            <div className="text-[14px] text-[#374151] truncate">{ticket.caller}</div>
            <div className="flex items-center gap-[8px] text-[13px] font-[500] text-[#0A0A0F]">
              {ticket.isAi ? <AiStrip /> : null}
              {!ticket.isAi ? <Avatar initials={ticket.ownerAvatar} /> : null}
              <span className="truncate">{ticket.ownerShort}</span>
            </div>
            <div
              className="flex items-center justify-end gap-[5px] text-[14px] tabular-nums"
              style={{ color: ticket.ageColor }}
            >
              <Clock size={14} />
              {ticket.age}
            </div>
            <button
              type="button"
              aria-label="Öffnen"
              className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md text-[#6B7280] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="hidden desktop:block">
        <div className="grid grid-cols-[1fr_88px_170px_36px] gap-[16px] p-[8px_20px_6px] text-[11px] font-[600] tracking-[.06em] uppercase text-[#9CA3AF]">
          <span>Ticket</span>
          <span>Offen seit</span>
          <span>Zuständig</span>
          <span />
        </div>
        {TICKETS.map((ticket) => (
          <div
            key={ticket.id}
            className="grid grid-cols-[1fr_88px_170px_36px] items-center gap-[16px] h-[60px] px-[20px] border-t border-[#F3F4F6] text-[13px] text-[#374151]"
          >
            <div className="min-w-0">
              <div className="text-[14px] font-[600] text-[#0A0A0F] truncate">{ticket.subject}</div>
              <div className="text-[12px] text-[#6B7280] mt-[2px] truncate">
                {ticket.caller} · {ticket.category}
              </div>
            </div>
            <div
              className="flex items-center gap-[6px] whitespace-nowrap font-[500]"
              style={{ color: ticket.ageColor }}
            >
              <Clock size={14} />
              {ticket.age}
            </div>
            <div className="flex items-center gap-[8px] min-w-0">
              {ticket.isAi ? <AiStrip /> : <Avatar initials={ticket.ownerAvatar} />}
              <span className="text-[13px] font-[500] text-[#0A0A0F] truncate">
                {ticket.ownerShort}
              </span>
            </div>
            <button
              type="button"
              aria-label="Ticket öffnen"
              className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md text-[#6B7280] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
