"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

interface SetupProgressCardProps {
  className?: string;
}

const STEPS = [
  { id: 1, label: "Mandant", done: true },
  { id: 2, label: "Mitarbeitende", done: true },
  { id: 3, label: "Telefonnummer", done: true },
  { id: 4, label: "Kalender", done: true },
  { id: 5, label: "E-Mail", done: true },
  { id: 6, label: "WhatsApp", done: false },
  { id: 7, label: "Testanruf", done: false },
];

const doneCount = STEPS.filter((s) => s.done).length;
const total = STEPS.length;
const percent = Math.round((doneCount / total) * 100);
const isComplete = percent === 100;

export function SetupProgressCard({ className = "" }: SetupProgressCardProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={`rounded-[10px] border border-[#E5E7EB] bg-white ${className ?? ""}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 max-md:px-4">
        {isComplete ? (
          <div className="flex-1">
            <h3 className="text-[16px] font-semibold text-[#0A0A0F]">Einrichtung abgeschlossen</h3>
            <p className="text-[13px] text-[#6B7280] mt-1">
              {doneCount} von {total} Schritten geschafft &middot; Telefonassistenz ist
              einsatzbereit
            </p>
          </div>
        ) : (
          <div className="flex-1">
            <h3 className="text-[16px] font-semibold text-[#0A0A0F]">Einrichtung</h3>
            <p className="text-[13px] text-[#6B7280] mt-1">
              {doneCount} von {total} Schritten abgeschlossen
            </p>
          </div>
        )}

        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:block w-[220px] h-[6px] rounded-[3px] bg-[#E5E7EB] overflow-hidden">
            <div
              className="h-full rounded-[3px] bg-[#0A0A0F] transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="text-[13px] font-semibold text-[#0A0A0F] tabular-nums">{percent}%</span>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="
              flex items-center justify-center
              w-[28px] h-[28px] rounded-lg
              text-[#6B7280] hover:bg-[#F5F7FA] transition-colors
              focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
            "
            aria-label={collapsed ? "Ausklappen" : "Einklappen"}
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </div>

      {/* Stepper */}
      {!collapsed && (
        <div className="px-5 pb-[18px] pt-4 max-md:px-4">
          {/* Desktop: row */}
          <div className="hidden sm:grid grid-cols-7 gap-0">
            {STEPS.map((step, idx) => (
              <div key={step.id} className="flex flex-col items-center">
                <div className="flex items-center w-full">
                  {/* Circle */}
                  <div className="flex-shrink-0 relative z-10">
                    <div
                      className={`
                        flex items-center justify-center
                        w-[28px] h-[28px] rounded-full border-2
                        ${step.done ? "bg-[#10B981] border-[#10B981]" : "bg-white border-[#D1D5DB]"}
                      `}
                    >
                      {step.done ? (
                        <Check size={14} className="text-white" />
                      ) : (
                        <span className="text-[12px] font-semibold text-[#6B7280]">{step.id}</span>
                      )}
                    </div>
                  </div>

                  {/* Connector line */}
                  {idx < total - 1 && (
                    <div className="flex-1 h-[2px] -ml-1 -mr-1" style={{ marginTop: 0 }}>
                      <div className={`h-full ${step.done ? "bg-[#10B981]" : "bg-[#E5E7EB]"}`} />
                    </div>
                  )}
                </div>

                {/* Label */}
                <span className="mt-2 text-[12px] text-center text-[#6B7280] leading-tight max-w-[80px]">
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          {/* Tablet: 2-col grid */}
          <div className="hidden md:grid sm:hidden grid-cols-2 gap-x-6 gap-y-4">
            {STEPS.map((step) => (
              <div key={step.id} className="flex items-center gap-3">
                <div
                  className={`
                    flex items-center justify-center flex-shrink-0
                    w-[28px] h-[28px] rounded-full border-2
                    ${step.done ? "bg-[#10B981] border-[#10B981]" : "bg-white border-[#D1D5DB]"}
                  `}
                >
                  {step.done ? (
                    <Check size={14} className="text-white" />
                  ) : (
                    <span className="text-[12px] font-semibold text-[#6B7280]">{step.id}</span>
                  )}
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0A0A0F]">{step.label}</p>
                  <p className="text-[12px] text-[#6B7280]">
                    {step.done ? "Erledigt" : "Ausstehend"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Mobile: stacked */}
          <div className="flex md:hidden flex-col gap-3">
            {STEPS.map((step) => (
              <div key={step.id} className="flex items-center gap-3">
                <div
                  className={`
                    flex items-center justify-center flex-shrink-0
                    w-[28px] h-[28px] rounded-full border-2
                    ${step.done ? "bg-[#10B981] border-[#10B981]" : "bg-white border-[#D1D5DB]"}
                  `}
                >
                  {step.done ? (
                    <Check size={14} className="text-white" />
                  ) : (
                    <span className="text-[12px] font-semibold text-[#6B7280]">{step.id}</span>
                  )}
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#0A0A0F]">{step.label}</p>
                  <p className="text-[12px] text-[#6B7280]">
                    {step.done ? "Erledigt" : "Ausstehend"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
