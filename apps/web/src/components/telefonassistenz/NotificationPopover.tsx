"use client";

import { X, Bell } from "lucide-react";
import { useEffect, useRef } from "react";

interface NotificationItem {
  id: string;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  text: string;
  time: string;
  unread?: boolean;
}

interface NotificationPopoverProps {
  open: boolean;
  onClose: () => void;
  items?: NotificationItem[];
}

const DEFAULT_ITEMS: NotificationItem[] = [
  {
    id: "1",
    icon: <Bell className="w-4 h-4 text-[#374151]" aria-hidden="true" />,
    iconBg: "bg-[#F3F4F6]",
    title: "Neue Anruferwartung",
    text: "3 Anrufer:innen warten seit über 5 Minuten in der Warteschleife.",
    time: "Vor 2 Min.",
    unread: true,
  },
  {
    id: "2",
    icon: <Bell className="w-4 h-4 text-[#374151]" aria-hidden="true" />,
    iconBg: "bg-[#FEE2E2]",
    title: "Weiterleitungsstörung",
    text: "+49 221 987 65 43 ist aktuell nicht erreichbar.",
    time: "Vor 15 Min.",
    unread: true,
  },
  {
    id: "3",
    icon: <Bell className="w-4 h-4 text-[#374151]" aria-hidden="true" />,
    iconBg: "bg-[#F3F4F6]",
    title: "Ticket #2041 abgeschlossen",
    text: "Das Ticket wurde von Anna Schmidt als erledigt markiert.",
    time: "Vor 1 Std.",
  },
];

export function NotificationPopover({
  open,
  onClose,
  items = DEFAULT_ITEMS,
}: NotificationPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      className="fixed right-6 top-[72px] w-[420px] max-md:left-4 max-md:right-4 max-md:w-auto max-md:top-[68px] rounded-[12px] bg-white border border-[#E5E7EB] shadow-[0_12px_32px_rgba(10,10,15,.16)] z-50 overflow-hidden"
      aria-label="Benachrichtigungen"
    >
      <div className="flex items-center justify-between px-4 py-[14px] border-b border-[#F3F4F6]">
        <h2 className="text-[15px] font-semibold text-[#0A0A0F]">Benachrichtigungen</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#F5F7FA] transition-colors"
        >
          <X className="w-4 h-4 text-[#6B7280]" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[400px] overflow-y-auto">
        {items.map((item) => (
          <div
            key={item.id}
            className={`grid grid-cols-[32px_1fr] gap-3 px-4 py-3 ${
              item.unread ? "bg-[#F5F7FA]" : ""
            } hover:bg-[#F9FAFB] transition-colors cursor-pointer`}
          >
            <div
              className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${item.iconBg}`}
            >
              {item.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#0A0A0F] truncate">{item.title}</p>
                <button
                  type="button"
                  aria-label="Benachrichtigung schließen"
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#F3F4F6] shrink-0 -mr-1"
                >
                  <X className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
                </button>
              </div>
              <p className="text-[12px] text-[#6B7280] mt-0.5 line-clamp-2">{item.text}</p>
              <span className="text-[11px] text-[#9CA3AF] mt-1 block">{item.time}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 py-3 border-t border-[#F3F4F6] flex items-center justify-between">
        <button
          type="button"
          className="text-[12px] font-medium text-[#0A0A0F] hover:text-[#374151] transition-colors"
        >
          Alle gelesen
        </button>
        <button
          type="button"
          className="text-[12px] font-medium text-[#6B7280] hover:text-[#0A0A0F] transition-colors"
        >
          Weitere laden
        </button>
      </div>
    </div>
  );
}
