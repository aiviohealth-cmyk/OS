"use client";

import { DemenzBiografieTab } from "@/components/pflegedoku/DemenzBiografieTab";
import { HautintegritätTab } from "@/components/pflegedoku/HautintegritätTab";
import { LnwTab } from "@/components/pflegedoku/LnwTab";
import { MassnahmenTab } from "@/components/pflegedoku/MassnahmenTab";
import { PflegeberichteTab } from "@/components/pflegedoku/PflegeberichteTab";
import { SisActive } from "@/components/pflegedoku/SisActive";
import { VitalwerteTab } from "@/components/pflegedoku/VitalwerteTab";
import { useState } from "react";

type SubTab = "sis" | "massnahmen" | "berichte" | "lnw" | "vitalwerte" | "demenz" | "haut";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "sis", label: "SIS" },
  { id: "massnahmen", label: "Maßnahmen" },
  { id: "berichte", label: "Berichte" },
  { id: "lnw", label: "LNW" },
  { id: "vitalwerte", label: "Vitalwerte" },
  { id: "demenz", label: "Demenz & Biografie" },
  { id: "haut", label: "Hautintegrität" },
];

export function PflegedokuTab({ patientId }: { patientId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("sis");

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b border-gray-200 bg-white shrink-0 overflow-x-auto">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex-shrink-0 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap sm:text-sm ${
              activeSubTab === tab.id
                ? "border-primary-500 text-primary-700 dark:text-primary-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            aria-selected={activeSubTab === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeSubTab === "sis" && <SisActive patientId={patientId} />}
        {activeSubTab === "massnahmen" && <MassnahmenTab patientId={patientId} />}
        {activeSubTab === "berichte" && <PflegeberichteTab patientId={patientId} />}
        {activeSubTab === "lnw" && <LnwTab patientId={patientId} />}
        {activeSubTab === "vitalwerte" && <VitalwerteTab patientId={patientId} />}
        {activeSubTab === "demenz" && <DemenzBiografieTab patientId={patientId} />}
        {activeSubTab === "haut" && <HautintegritätTab patientId={patientId} />}
      </div>
    </div>
  );
}
