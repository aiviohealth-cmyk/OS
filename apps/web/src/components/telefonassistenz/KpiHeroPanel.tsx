"use client";

import { useState, useRef, useEffect } from "react";
import { TrendingUp, PhoneCall, Clock, DollarSign, TicketCheck, FileText } from "lucide-react";

interface KpiHeroPanelProps {
  className?: string;
}

function CountUp({ end, duration = 600 }: { end: number; duration?: number }) {
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const startTime = performance.now();
    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(eased * end));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [end, duration]);

  return <span className="tabular-nums">{value.toLocaleString("de-DE")}</span>;
}

const barData = [
  { day: "Mo", value: 28 },
  { day: "Di", value: 34 },
  { day: "Mi", value: 22 },
  { day: "Do", value: 31 },
  { day: "Fr", value: 27 },
  { day: "Sa", value: 18 },
  { day: "So", value: 24 },
];
const maxBar = Math.max(...barData.map((b) => b.value));

export function KpiHeroPanel({ className = "" }: KpiHeroPanelProps) {
  return (
    <div
      className={`bg-white border border-[#E5E7EB] rounded-[10px] p-[28px_32px] shadow-[0_4px_12px_rgba(10,10,15,0.08)] max-md:p-5 ${className ?? ""}`}
    >
      <div className="grid grid-cols-[1fr_1.15fr] gap-10 max-lg:grid-cols-2 max-lg:gap-x-10 max-md:grid-cols-1 max-md:gap-6">
        {/* Left: Calls */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <PhoneCall size={16} className="text-[#6B7280]" />
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6B7280]">
              Anrufe diese Woche
            </span>
          </div>

          <div className="text-[56px] font-bold tracking-[-0.03em] text-[#0A0A0F] leading-none mt-2 max-md:text-[48px]">
            <CountUp end={184} />
          </div>

          {/* 7-day bar chart */}
          <div className="flex items-end gap-1.5 mt-5 h-[56px]">
            {barData.map((bar) => (
              <div key={bar.day} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-[2px] bg-[#0A0A0F] transition-all duration-700"
                  style={{
                    height: `${(bar.value / maxBar) * 100}%`,
                    maxHeight: "46px",
                  }}
                />
                <span className="text-[10px] text-[#9CA3AF] tabular-nums">{bar.day}</span>
              </div>
            ))}
          </div>

          {/* Ticket Split */}
          <div className="flex items-center gap-6 mt-5 pt-4 border-t border-[#F3F4F6]">
            <div className="flex items-center gap-2">
              <FileText size={14} className="text-[#6B7280]" />
              <span className="text-[12px] text-[#6B7280]">Tickets</span>
              <span className="text-[14px] font-semibold text-[#0A0A0F] tabular-nums">184</span>
            </div>
            <div className="flex items-center gap-2">
              <TicketCheck size={14} className="text-[#10B981]" />
              <span className="text-[12px] text-[#6B7280]">Erledigt</span>
              <span className="text-[14px] font-semibold text-[#0A0A0F] tabular-nums">172</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-[#F59E0B]" />
              <span className="text-[12px] text-[#6B7280]">Offen</span>
              <span className="text-[14px] font-semibold text-[#0A0A0F] tabular-nums">12</span>
            </div>
          </div>
        </div>

        {/* Right: Savings */}
        <div className="border-l border-[#F3F4F6] pl-10 max-lg:pl-10 max-md:border-l-0 max-md:pl-0 max-md:pt-6">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-[#047857]" />
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#047857]">
              Kosteneinsparung
            </span>
          </div>

          <div className="flex items-center gap-3 mt-2">
            <span className="text-[56px] font-bold tracking-[-0.03em] text-[#047857] leading-none max-md:text-[48px]">
              +226,60 €
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4mm] text-[8pt] font-semibold bg-[#D1FAE5] text-[#047857]">
              Netto +173,50 €
            </span>
          </div>

          <p className="text-[13px] text-[#6B7280] mt-2">
            412 Gesprächsminuten &times; 33 €/h Verwaltungszeit
          </p>

          {/* Secondary KPIs */}
          <div className="grid grid-cols-3 gap-6 pt-4 border-t border-[#F3F4F6] mt-6">
            <div>
              <div className="flex items-center gap-1.5">
                <Clock size={14} className="text-[#6B7280]" />
                <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#6B7280]">
                  Gesprächsminuten
                </span>
              </div>
              <p className="text-[20px] font-semibold text-[#0A0A0F] mt-1 tabular-nums">
                412 <span className="text-[13px] text-[#6B7280] font-normal">min</span>
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <DollarSign size={14} className="text-[#6B7280]" />
                <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#6B7280]">
                  KI-Kosten
                </span>
              </div>
              <p className="text-[20px] font-semibold text-[#0A0A0F] mt-1 tabular-nums">53,10 €</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <TrendingUp size={14} className="text-[#047857]" />
                <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#047857]">
                  Netto
                </span>
              </div>
              <p className="text-[20px] font-semibold text-[#047857] mt-1 tabular-nums">
                +173,50 €
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
