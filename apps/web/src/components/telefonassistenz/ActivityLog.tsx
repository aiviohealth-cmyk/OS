"use client";

import { useState } from "react";
import { PhoneCall, Ticket, Activity } from "lucide-react";

interface ActivityLogProps {
  className?: string;
}

const ACTIVITY_LOG = [
  {
    time: "14:23",
    text: "Anruf von Dr. Weber (15:42 min)",
    ticket: "#2038",
    icon: PhoneCall,
  },
  {
    time: "13:15",
    text: "Ticket #2037 aktualisiert",
    ticket: "#2037",
    icon: Ticket,
  },
  {
    time: "12:00",
    text: "WhatsApp-Nachricht an Elisabeth M. gesendet",
    ticket: null,
    icon: Activity,
  },
  {
    time: "10:45",
    text: "Anruf von AOK Rheinland (8:20 min)",
    ticket: "#2036",
    icon: PhoneCall,
  },
];

function AiStrip() {
  return <span className="flex-shrink-0 w-[3px] h-[18px] rounded-[2px] bg-[--ai-gradient]" />;
}

export function ActivityLog({ className = "" }: ActivityLogProps) {
  const [showAll, setShowAll] = useState(false);
  const displayed = showAll ? ACTIVITY_LOG : ACTIVITY_LOG.slice(0, 3);

  return (
    <div
      className={`rounded-[10px] border border-[#E5E7EB] bg-white overflow-hidden ${className ?? ""}`}
    >
      <div className="flex items-center justify-between p-[16px_20px] border-b border-[#F3F4F6]">
        <div className="flex items-center gap-2">
          <AiStrip />
          <div>
            <h3 className="text-[16px] font-semibold text-[#0A0A0F]">Was Mira zuletzt getan hat</h3>
            <p className="text-[13px] text-[#6B7280]">Heute &middot; 47 Aktionen</p>
          </div>
        </div>
      </div>

      <div className="p-[6px_20px_12px] flex flex-col">
        {displayed.map((entry, index) => (
          <div
            key={entry.time + entry.text}
            className="grid grid-cols-[42px_24px_1fr] gap-[10px] py-[9px] items-start max-md:grid-cols-[40px_1fr]"
            style={{
              borderTop: index > 0 ? "1px solid #F3F4F6" : "transparent",
            }}
          >
            <span className="text-[12px] tabular-nums text-[#6B7280] leading-6">{entry.time}</span>

            <div className="flex items-center justify-center w-[24px] h-[24px] rounded-md bg-[#F3F4F6] flex-shrink-0 max-md:hidden">
              <entry.icon size={13} className="text-[#374151]" />
            </div>

            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[#0A0A0F] leading-[1.4]">{entry.text}</p>
              {entry.ticket && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[12px] text-[#6B7280] hover:underline mt-0.5 focus-visible:outline-none focus-visible:underline"
                >
                  <Ticket size={11} className="inline" />
                  {entry.ticket} ansehen
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {ACTIVITY_LOG.length === 0 && <ActivityEmptyState />}

      {ACTIVITY_LOG.length > 3 && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="
            w-full py-3 text-[13px] font-medium text-[#6B7280]
            hover:bg-[#F9FAFB] transition-colors text-center
            focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_3px_rgba(10,10,15,0.12)]
          "
        >
          Weitere anzeigen
        </button>
      )}
    </div>
  );
}

function ActivityEmptyState() {
  return (
    <div className="flex flex-col items-center py-12 px-5 text-center">
      <Activity size={32} className="text-[#9CA3AF] mb-3" />
      <p className="text-[14px] font-semibold text-[#0A0A0F]">Heute noch keine Aktionen</p>
      <p className="text-[13px] text-[#6B7280] mt-1 max-w-[280px]">
        Sobald Mira Anrufe entgegennimmt oder Aufgaben erledigt, erscheinen sie hier.
      </p>
    </div>
  );
}
