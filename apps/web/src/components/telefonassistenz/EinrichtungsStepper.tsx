"use client";

import { Check } from "lucide-react";

interface Step {
  key: string;
  icon: string;
  label: string;
  detail: string;
  done: boolean;
  todo: boolean;
  stepNumber: number;
  action?: string;
}

const STEPS: Step[] = [
  {
    key: "mandant",
    icon: "building",
    label: "Mandant",
    detail: "Pflegedienst hinterlegt",
    done: true,
    todo: false,
    stepNumber: 1,
  },
  {
    key: "mitarbeiter",
    icon: "users",
    label: "Mitarbeitende",
    detail: "3 von 5 freigegeben",
    done: true,
    todo: false,
    stepNumber: 2,
  },
  {
    key: "telefonnummer",
    icon: "phone",
    label: "Telefonnummer",
    detail: "+49 221 987 65 43",
    done: true,
    todo: false,
    stepNumber: 3,
  },
  {
    key: "kalender",
    icon: "calendar",
    label: "Kalender",
    detail: "2 verbunden",
    done: true,
    todo: false,
    stepNumber: 4,
  },
  {
    key: "email",
    icon: "mail",
    label: "E-Mail",
    detail: "mira@pflegedienst.de",
    done: true,
    todo: false,
    stepNumber: 5,
  },
  {
    key: "whatsapp",
    icon: "message-circle",
    label: "WhatsApp",
    detail: "Noch nicht verbunden",
    done: false,
    todo: true,
    stepNumber: 6,
    action: "Jetzt verbinden",
  },
  {
    key: "testanruf",
    icon: "phone-forwarded",
    label: "Testanruf",
    detail: "Noch nicht getätigt",
    done: false,
    todo: true,
    stepNumber: 7,
    action: "Testanruf starten",
  },
];

const doneCount = STEPS.filter((s) => s.done).length;
const totalSteps = STEPS.length;
const pct = Math.round((doneCount / totalSteps) * 100);

function StepIcon({ icon }: { icon: string }) {
  const icons: Record<string, React.ReactNode> = {
    building: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
        <path d="M9 22v-4h6v4" />
        <path d="M8 6h.01" />
        <path d="M16 6h.01" />
        <path d="M12 6h.01" />
        <path d="M12 10h.01" />
        <path d="M12 14h.01" />
        <path d="M16 10h.01" />
        <path d="M16 14h.01" />
        <path d="M8 10h.01" />
        <path d="M8 14h.01" />
      </svg>
    ),
    users: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    phone: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
    calendar: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    mail: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
    "message-circle": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    "phone-forwarded": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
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
        <polyline points="18 2 22 6 18 10" />
        <line x1="14" y1="6" x2="22" y2="6" />
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  };
  return <>{icons[icon]}</>;
}

function DesktopStepper() {
  return (
    <div className="hidden desktop:grid grid-cols-7 gap-0 p-[20px] pb-[18px]">
      {STEPS.map((step, i) => (
        <div key={step.key} className="flex flex-col gap-[10px] min-w-0 pr-[8px]">
          <div className="flex items-center gap-0 mr-[-8px]">
            <span
              className="w-[28px] h-[28px] rounded-[50%] flex-none inline-flex items-center justify-center box-border"
              style={{
                background: step.done ? "#10B981" : "#FFFFFF",
                border: step.done ? "2px solid #10B981" : "2px solid #D1D5DB",
                color: step.done ? "#FFFFFF" : "#6B7280",
              }}
            >
              {step.done ? (
                <Check size={14} strokeWidth={2.5} />
              ) : (
                <span className="text-[12px] font-[600]">{step.stepNumber}</span>
              )}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className="flex-1 h-[2px]"
                style={{ background: step.done ? "#10B981" : "#E5E7EB" }}
              />
            )}
          </div>
          <div className="flex flex-col gap-[3px] pr-[12px]">
            <div className="flex items-center gap-[6px]">
              <span
                className="text-[#374151]"
                style={step.done ? { color: "#374151" } : { color: "#9CA3AF" }}
              >
                <StepIcon icon={step.icon} />
              </span>
              <span className="text-[13px] font-[600] text-[#0A0A0F] leading-[1.3]">
                {step.label}
              </span>
            </div>
            <div className="text-[12px] text-[#6B7280] leading-[1.4]">{step.detail}</div>
          </div>
          {step.todo && step.action && (
            <div className="flex mt-auto">
              <button
                type="button"
                className="inline-flex items-center justify-center h-[28px] px-3 text-[12px] font-medium rounded-md bg-[var(--brand-ink)] text-white hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
              >
                {step.action}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function TabletStepper() {
  return (
    <div className="hidden tablet:grid desktop:hidden grid-cols-2 gap-x-[24px] gap-y-0 px-[20px] pb-[8px] pt-[4px]">
      {STEPS.map((step) => (
        <div
          key={step.key}
          className="flex items-center gap-[12px] min-h-[56px] py-[8px] border-t border-[#F3F4F6]"
        >
          <span
            className="w-[28px] h-[28px] rounded-[50%] flex-none inline-flex items-center justify-center box-border"
            style={{
              background: step.done ? "#10B981" : "#FFFFFF",
              border: step.done ? "2px solid #10B981" : "2px solid #D1D5DB",
              color: step.done ? "#FFFFFF" : "#6B7280",
            }}
          >
            {step.done ? (
              <Check size={14} strokeWidth={2.5} />
            ) : (
              <span className="text-[12px] font-[600]">{step.stepNumber}</span>
            )}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-[600] text-[#0A0A0F]">{step.label}</div>
            <div className="text-[12px] text-[#6B7280] mt-[1px]">{step.detail}</div>
          </div>
          {step.todo && step.action && (
            <button
              type="button"
              className="inline-flex items-center justify-center h-[28px] mobile:h-[32px] px-3 text-[12px] font-medium rounded-md bg-[var(--brand-ink)] text-white hover:bg-[var(--brand-slate)] transition-colors flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
            >
              {step.action}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function MobileStepper() {
  return (
    <div className="desktop:hidden tablet:hidden flex flex-col px-[16px]">
      {STEPS.map((step) => (
        <div
          key={step.key}
          className="flex items-center gap-[12px] min-h-[56px] py-[8px] border-t border-[#F3F4F6]"
        >
          <span
            className="w-[28px] h-[28px] rounded-[50%] flex-none inline-flex items-center justify-center box-border"
            style={{
              background: step.done ? "#10B981" : "#FFFFFF",
              border: step.done ? "2px solid #10B981" : "2px solid #D1D5DB",
              color: step.done ? "#FFFFFF" : "#6B7280",
            }}
          >
            {step.done ? (
              <Check size={14} strokeWidth={2.5} />
            ) : (
              <span className="text-[12px] font-[600]">{step.stepNumber}</span>
            )}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-[600] text-[#0A0A0F]">{step.label}</div>
            <div className="text-[12px] text-[#6B7280] mt-[1px]">{step.detail}</div>
          </div>
          {step.todo && step.action && (
            <button
              type="button"
              className="inline-flex items-center justify-center h-[32px] px-3 text-[12px] font-medium rounded-md bg-[var(--brand-ink)] text-white hover:bg-[var(--brand-slate)] transition-colors flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]"
            >
              {step.action}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function EinrichtungsStepper() {
  const statusLabel =
    doneCount === totalSteps
      ? "7 von 7 Schritten geschafft"
      : `${doneCount} von ${totalSteps} Schritten erledigt`;
  const statusSub =
    doneCount === totalSteps
      ? "Telefonassistenz ist einsatzbereit"
      : "Nächster Schritt: WhatsApp verbinden";

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[10px] overflow-hidden">
      <div className="flex items-center gap-[20px] p-[16px] pr-[20px] tablet:p-[14px] tablet:pr-[20px] border-b border-[#F3F4F6]">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-[10px]">
            <span className="text-[16px] font-[600] text-[#0A0A0F]">Einrichtung</span>
            <span className="text-[13px] font-[600] text-[#047857]">{statusLabel}</span>
          </div>
          <div className="text-[13px] text-[#6B7280] mt-[2px]">{statusSub}</div>
        </div>
        <div className="flex items-center gap-[10px] min-w-[220px] tablet:min-w-[180px] mobile:min-w-0 mobile:w-full">
          <div className="flex-1 h-[6px] rounded-[3px] bg-[#E5E7EB] overflow-hidden">
            <div className="h-full rounded-[3px] bg-[#0A0A0F]" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[13px] font-[600] text-[#0A0A0F] tabular-nums">{pct}%</span>
        </div>
      </div>
      <DesktopStepper />
      <TabletStepper />
      <MobileStepper />
    </div>
  );
}
