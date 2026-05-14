"use client";

import { useState } from "react";

type SubTab = "uebersicht" | "besuchsbericht" | "vitalwerte" | "wundmanagement" | "medikation";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "uebersicht", label: "Übersicht" },
  { id: "besuchsbericht", label: "Besuchsbericht" },
  { id: "vitalwerte", label: "Vitalwerte" },
  { id: "wundmanagement", label: "Wundmanagement" },
  { id: "medikation", label: "Medikation" },
];

export function PflegedokuTab({ patientId }: { patientId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("uebersicht");

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tab bar */}
      <div className="flex border-b border-gray-200 bg-white shrink-0 overflow-x-auto">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex-shrink-0 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap sm:text-sm ${
              activeSubTab === tab.id
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            aria-selected={activeSubTab === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      <div className="flex-1 overflow-y-auto">
        {activeSubTab === "uebersicht" && <UebersichtSubTab patientId={patientId} />}
        {activeSubTab === "besuchsbericht" && <BesuchsberichtSubTab patientId={patientId} />}
        {activeSubTab === "vitalwerte" && <VitalwerteSubTab patientId={patientId} />}
        {activeSubTab === "wundmanagement" && <WundmanagementSubTab patientId={patientId} />}
        {activeSubTab === "medikation" && <MedikationSubTab patientId={patientId} />}
      </div>
    </div>
  );
}

function UebersichtSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center">
        <ClipboardListIcon className="w-7 h-7 text-blue-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Pflegedokumentation Übersicht</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Alle Dokumentationseinträge für diesen Klienten werden hier zentral angezeigt.
        </p>
      </div>
      <div className="flex gap-2 mt-2">
        <button
          type="button"
          className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          Zum Doku-Modul
        </button>
      </div>
    </div>
  );
}

function BesuchsberichtSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center">
        <ClipboardCheckIcon className="w-7 h-7 text-green-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Besuchsberichte</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Dokumentation der Pflegebesuche mit Tätigkeitsnachweisen.
        </p>
      </div>
    </div>
  );
}

function VitalwerteSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
        <HeartPulseIcon className="w-7 h-7 text-red-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Vitalwerte</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Blutdruck, Puls, Temperatur und andere Vitalparameter.
        </p>
      </div>
    </div>
  );
}

function WundmanagementSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-purple-50 flex items-center justify-center">
        <BandageIcon className="w-7 h-7 text-purple-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Wundmanagement</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Wunddokumentation und Verbandswechsel.
        </p>
      </div>
    </div>
  );
}

function MedikationSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center">
        <PillIcon className="w-7 h-7 text-amber-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Medikation</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Medikamentenplan und Verabreichungsnachweise.
        </p>
      </div>
    </div>
  );
}

// Icons

function ClipboardListIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
      <path d="M9 12h6" />
      <path d="M9 16h6" />
    </svg>
  );
}

function ClipboardCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function HeartPulseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      <path d="M3.22 12H9.5l.5 9 2-9.5L14 12h6.78" />
    </svg>
  );
}

function BandageIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 10v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2Z" />
      <path d="M14 10V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v4" />
      <path d="M10 14v4a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-4" />
      <path d="M6 10V6" />
      <path d="M18 14v4" />
    </svg>
  );
}

function PillIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
      <path d="m8.5 8.5 7 7" />
    </svg>
  );
}
