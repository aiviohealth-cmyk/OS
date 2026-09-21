"use client";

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

function LogIcon({ icon }: { icon: string }) {
  const icons: Record<string, React.ReactNode> = {
    phone: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
    "check-circle": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
    "message-circle": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    "file-text": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    "user-plus": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="22" y1="11" x2="16" y2="11" />
      </svg>
    ),
    clock: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  };
  return <>{icons[icon]}</>;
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
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6B7280"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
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
