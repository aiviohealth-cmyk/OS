"use client";

import { useEffect, useRef, useState } from "react";

const HOUR_RATE = 33;
const CALLS = 184;
const DONE = 172;
const OPEN = 12;
const SAVINGS = 226.6;
const MINUTES = 412;
const AI_COST = 53.1;
const NETTO = 173.5;

interface BarDay {
  label: string;
  value: number;
  max: number;
}

const DAYS: BarDay[] = [
  { label: "Sa", value: 18, max: 32 },
  { label: "So", value: 30, max: 32 },
  { label: "Mo", value: 28, max: 32 },
  { label: "Di", value: 32, max: 32 },
  { label: "Mi", value: 24, max: 32 },
  { label: "Do", value: 30, max: 32 },
  { label: "Fr", value: 22, max: 32 },
];

function useCountUp(target: number, duration: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const start = performance.now();
    function animate(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayed(+(target * eased).toFixed(2));
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }, [target, duration]);

  return { ref, displayed };
}

function CountUp({
  value,
  duration = 600,
  prefix = "",
  suffix = "",
  className = "",
}: { value: number; duration?: number; prefix?: string; suffix?: string; className?: string }) {
  const { ref, displayed } = useCountUp(value, duration);
  const formatted =
    value % 1 === 0
      ? displayed.toLocaleString("de-DE")
      : displayed.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </div>
  );
}

function CallsColumn() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-[700] tracking-[.14em] uppercase text-[#6B7280]">
          Letzte 7 Tage · 5. – 11. Sept.
        </span>
        <div className="flex items-center gap-[2px] max-sm:hidden">
          {["7 Tage", "30 Tage", "Monat"].map((label) => (
            <button
              key={label}
              type="button"
              className={`h-[22px] px-[6px] text-[11px] font-[600] rounded-[4px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)] ${
                label === "7 Tage"
                  ? "bg-[#0A0A0F] text-white"
                  : "text-[#6B7280] hover:text-[#0A0A0F]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <CountUp
        value={CALLS}
        className="text-[56px] mobile:text-[48px] font-[700] tracking-[-.03em] leading-[1] mt-[20px] text-[#0A0A0F]"
      />
      <div className="text-[15px] text-[#374151] mt-[8px]">
        Anrufe entgegengenommen · <span className="text-[#047857] font-[600]">+12 %</span> vs.
        Vorwoche
      </div>
      <div className="flex items-end gap-[6px] h-[56px] mobile:h-[48px] mt-[24px]">
        {DAYS.map((day) => {
          return (
            <div
              key={day.label}
              className="flex flex-col justify-end items-center gap-[6px] h-full min-h-0 flex-1"
            >
              <div
                className="w-full rounded-[3px_3px_0_0]"
                style={{
                  height: `${Math.max(4, (day.value / day.max) * 100)}%`,
                  background: day.value > 0 ? "#0A0A0F" : "#E5E7EB",
                }}
              />
              <span className="text-[11px] text-[#6B7280]">{day.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-[20px] mt-[16px] pt-[14px] border-t border-[#E5E7EB]">
        <div className="flex flex-col gap-[2px]">
          <div className="text-[11px] font-[600] tracking-[.08em] uppercase text-[#6B7280]">
            Tickets
          </div>
          <div className="text-[20px] font-[600] text-[#0A0A0F] tracking-[-.01em]">{CALLS}</div>
          <div className="text-[12px] text-[#6B7280]">eins je Anruf · 26 mit Aufgabe</div>
        </div>
        <div className="flex flex-col gap-[2px]">
          <div className="text-[11px] font-[600] tracking-[.08em] uppercase text-[#6B7280]">
            Erledigt
          </div>
          <div className="text-[20px] font-[600] text-[#0A0A0F] tracking-[-.01em]">{DONE}</div>
          <div className="text-[12px] text-[#6B7280]">151 durch Mira · 21 im Team</div>
        </div>
        <div className="flex flex-col gap-[2px]">
          <div className="text-[11px] font-[600] tracking-[.08em] uppercase text-[#6B7280]">
            Offen
          </div>
          <div className="text-[20px] font-[600] text-[#D97706] tracking-[-.01em]">{OPEN}</div>
          <div className="text-[12px] text-[#6B7280]">Ø 1 Tg 9 h offen</div>
        </div>
      </div>
    </div>
  );
}

function SavingsColumn() {
  return (
    <div className="border-l border-[#F3F4F6] pl-[40px] mobile:border-l-0 mobile:pl-0 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-[8px]">
          <span className="text-[11px] font-[700] tracking-[.14em] uppercase text-[#047857]">
            Eingespart
          </span>
          <span className="inline-flex items-center px-[6px] h-[20px] rounded-[6px] bg-[#D1FAE5] text-[11px] font-[600] text-[#047857]">
            Netto +{NETTO.toFixed(2).replace(".", ",")} €
          </span>
        </div>
        <CountUp
          value={SAVINGS}
          prefix="+"
          suffix=" €"
          className="text-[56px] mobile:text-[48px] font-[700] tracking-[-.03em] leading-[1] mt-[20px] text-[#047857]"
        />
        <div className="text-[15px] text-[#374151] mt-[8px]">
          {MINUTES} Gesprächsminuten ×{" "}
          <span className="border-b border-dashed border-[#9CA3AF] cursor-help">
            {HOUR_RATE} €/h
          </span>{" "}
          Verwaltungszeit
        </div>
      </div>
      <div className="grid grid-cols-1 tablet:grid-cols-3 gap-[24px] border-t border-[#F3F4F6] pt-[16px] mt-[20px]">
        <div>
          <div className="text-[11px] font-[700] tracking-[.12em] uppercase text-[#6B7280]">
            Gesprächsminuten
          </div>
          <div className="text-[20px] font-[600] tracking-[-.02em] mt-[6px] text-[#0A0A0F]">
            {MINUTES} <span className="text-[13px] font-[500] text-[#6B7280]">min</span>
          </div>
          <div className="text-[12px] text-[#6B7280] mt-[2px]">
            386 eingehend · 26 ausgehend (Rückrufe)
          </div>
        </div>
        <div>
          <div className="text-[11px] font-[700] tracking-[.12em] uppercase text-[#6B7280]">
            KI-Kosten
          </div>
          <div className="text-[20px] font-[600] tracking-[-.02em] mt-[6px] text-[#0A0A0F]">
            {AI_COST.toFixed(2).replace(".", ",")} €
          </div>
          <div className="text-[12px] text-[#6B7280] mt-[2px]">
            Telefonie 49,44 € · Verarbeitung 3,66 €
          </div>
        </div>
        <div>
          <div className="text-[11px] font-[700] tracking-[.12em] uppercase text-[#6B7280]">
            Netto
          </div>
          <div className="text-[20px] font-[700] tracking-[-.02em] mt-[6px] text-[#047857]">
            +{NETTO.toFixed(2).replace(".", ",")} €
          </div>
          <div className="text-[12px] text-[#6B7280] mt-[2px]">
            Ersparnis abzüglich aller KI-Kosten
          </div>
        </div>
      </div>
    </div>
  );
}

export function BilanzPanel() {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[28px_32px] mobile:p-[24px] mobile:gap-[20px] shadow-[0_4px_12px_rgba(10,10,15,.08)] grid grid-cols-1 tablet:grid-cols-2 mobile:flex mobile:flex-col gap-[40px] tablet:gap-x-[40px] mobile:gap-y-[20px]">
      <CallsColumn />
      <SavingsColumn />
    </div>
  );
}
