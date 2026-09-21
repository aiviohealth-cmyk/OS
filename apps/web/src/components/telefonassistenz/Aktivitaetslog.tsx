"use client";

import { CheckCircle, Clock, FileText, Lock, MessageCircle, Phone, UserPlus } from "lucide-react";
import { AiStripFill } from "./AiStrip";

interface LogEntry {
  id: string;
  time: string;
  icon: string;
  text: string;
  sub: string;
  hasLink: boolean;
  link?: string;
  border: string;
}

const LOGS: LogEntry[] = [
  {
    id: "log-1",
    time: "14:23",
    icon: "phone",
    text: "Anruf beendet · 4:32 min",
    sub: "Elisabeth Müller · Verordnung nicht erhalten",
    hasLink: true,
    link: "#2041",
    border: "transparent",
  },
  {
    id: "log-2",
    time: "13:55",
    icon: "check-circle",
    text: "Ticket #2038 abgeschlossen",
    sub: "Fragen zur neuen Medikation · erledigt durch KI Mira",
    hasLink: false,
    border: "#F3F4F6",
  },
  {
    id: "log-3",
    time: "13:12",
    icon: "message-circle",
    text: "Rückruf vereinbart",
    sub: "Dr. Weber · 15:30 Uhr · Betreff: Laborwerte",
    hasLink: false,
    border: "#F3F4F6",
  },
  {
    id: "log-4",
    time: "12:45",
    icon: "file-text",
    text: "Wissenseintrag aktualisiert",
    sub: "Öffnungszeiten · Gültigkeit bis 31.12.2026",
    hasLink: false,
    border: "#F3F4F6",
  },
  {
    id: "log-5",
    time: "12:03",
    icon: "phone",
    text: "Anruf beendet · 8:15 min",
    sub: "Renate Schröder · Rechnungskopie anfordern",
    hasLink: true,
    link: "#2032",
    border: "#F3F4F6",
  },
  {
    id: "log-6",
    time: "11:30",
    icon: "user-plus",
    text: "Neuer Kontakt angelegt",
    sub: "Praxis Dr. Weber · Hinterlegt: Standard",
    hasLink: false,
    border: "#F3F4F6",
  },
  {
    id: "log-7",
    time: "10:15",
    icon: "phone",
    text: "Anruf beendet · 2:08 min",
    sub: "Petra Klein · Hilfe bei Antrag",
    hasLink: true,
    link: "#2029",
    border: "#F3F4F6",
  },
  {
    id: "log-8",
    time: "09:44",
    icon: "clock",
    text: "Ticket #2027 in Bearbeitung",
    sub: "Terminänderung Pflegebesuch · zugewiesen an Anna S.",
    hasLink: false,
    border: "#F3F4F6",
  },
];

const ICON_MAP = {
  phone: Phone,
  "check-circle": CheckCircle,
  "message-circle": MessageCircle,
  "file-text": FileText,
  "user-plus": UserPlus,
  clock: Clock,
} as const;

function LogIcon({ icon }: { icon: string }) {
  const Icon = ICON_MAP[icon as keyof typeof ICON_MAP];
  if (!Icon) return null;
  return <Icon size={13} aria-hidden="true" />;
}

function DesktopLog() {
  return (
    <div className="hidden desktop:flex flex-col p-[6px_20px_12px] flex-1">
      {LOGS.map((entry, i) => (
        <div
          key={entry.id}
          className="grid grid-cols-[42px_24px_1fr] gap-[10px] items-start py-[9px]"
          style={{ borderTop: `1px solid ${entry.border}` }}
        >
          <span className="text-[12px] text-[#6B7280] tabular-nums pt-[3px]">{entry.time}</span>
          <span className="w-[24px] h-[24px] rounded-[6px] bg-[#F3F4F6] inline-flex items-center justify-center flex-none text-[#374151]">
            <LogIcon icon={entry.icon} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-[500] text-[#0A0A0F] leading-[1.4]">{entry.text}</div>
            <div className="flex items-center gap-[6px] text-[12px] text-[#6B7280] mt-[1px] leading-[1.4]">
              <span className="min-w-0 truncate">{entry.sub}</span>
              {entry.hasLink && entry.link && (
                <a
                  href={entry.link}
                  className="inline-flex items-center gap-[3px] text-[#0A0A0F] no-underline whitespace-nowrap font-[500]"
                >
                  <Lock size={11} color="#6B7280" aria-hidden="true" />
                  {entry.link}
                </a>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TabletLog() {
  return (
    <div className="hidden tablet:flex desktop:hidden flex-col p-[4px_20px_10px] flex-1">
      {LOGS.map((entry, i) => (
        <div
          key={entry.id}
          className="grid grid-cols-[42px_24px_1fr] gap-[10px] items-start py-[9px]"
          style={{ borderTop: `1px solid ${entry.border}` }}
        >
          <span className="text-[12px] text-[#6B7280] tabular-nums pt-[3px]">{entry.time}</span>
          <span className="w-[24px] h-[24px] rounded-[6px] bg-[#F3F4F6] inline-flex items-center justify-center flex-none text-[#374151]">
            <LogIcon icon={entry.icon} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-[500] text-[#0A0A0F] leading-[1.4]">{entry.text}</div>
            <div className="text-[12px] text-[#6B7280] mt-[1px] leading-[1.4] truncate">
              {entry.sub}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MobileLog() {
  return (
    <div className="hidden mobile:flex desktop:hidden tablet:hidden flex-col p-[4px_16px_10px] flex-1">
      {LOGS.map((entry, i) => (
        <div
          key={entry.id}
          className="grid grid-cols-[40px_1fr] gap-[10px] items-start py-[10px]"
          style={{ borderTop: `1px solid ${entry.border}` }}
        >
          <span className="text-[12px] text-[#6B7280] tabular-nums pt-[2px]">{entry.time}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-[6px]">
              <span className="w-[16px] h-[16px] flex-none text-[#374151]">
                <LogIcon icon={entry.icon} />
              </span>
              <span className="text-[14px] font-[500] text-[#0A0A0F] leading-[1.35]">
                {entry.text}
              </span>
            </div>
            <div className="text-[12px] text-[#6B7280] mt-[2px] leading-[1.4]">{entry.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Aktivitaetslog() {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[10px] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between p-[16px] pr-[20px] border-b border-[#F3F4F6]">
        <div className="flex items-center gap-[10px]">
          <AiStripFill />
          <div>
            <div className="text-[16px] font-[600] text-[#0A0A0F]">Was Mira zuletzt getan hat</div>
            <div className="text-[13px] text-[#6B7280] mt-[2px]">Heute · 47 Aktionen</div>
          </div>
        </div>
      </div>
      <DesktopLog />
      <TabletLog />
      <MobileLog />
    </div>
  );
}
