"use client";

import { useState, useMemo } from "react";
import { useLeistungsplanungen, useLpBlocks } from "@/hooks/useLeistungsplanung";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { CreatePlanModal } from "./CreatePlanModal";
import { BudgetSidebar } from "./BudgetSidebar";
import { Plus, ChevronDown, Clock } from "lucide-react";
import type { LpBlock, LpEinsatz } from "@/lib/api/leistungsplanung";

interface LeistungsplanungKlientenTabProps {
  patientId: string;
}

interface BlockWithStats extends LpBlock {
  totalMinutes: number;
  einsatzCount: number;
}

const DEFAULT_BLOCKS: LpBlock[] = [
  {
    id: "morgen",
    name: "Morgen",
    zeitfensterStart: "06:00",
    zeitfensterEnd: "09:00",
    reihenfolge: 1,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "vormittag",
    name: "Vormittag",
    zeitfensterStart: "09:00",
    zeitfensterEnd: "12:00",
    reihenfolge: 2,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "nachmittag",
    name: "Nachmittag",
    zeitfensterStart: "12:00",
    zeitfensterEnd: "15:00",
    reihenfolge: 3,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "abend",
    name: "Abend",
    zeitfensterStart: "18:00",
    zeitfensterEnd: "21:00",
    reihenfolge: 4,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "nacht",
    name: "Nacht",
    zeitfensterStart: "21:00",
    zeitfensterEnd: "06:00",
    reihenfolge: 5,
    isCustom: false,
    einsaetze: [],
  },
];

function buildBlockList(apiBlocks: LpBlock[] | undefined): BlockWithStats[] {
  const source = apiBlocks && apiBlocks.length > 0 ? apiBlocks : DEFAULT_BLOCKS;
  const apiNames = new Set(source.map((b) => b.name.toLowerCase()));
  const filler = DEFAULT_BLOCKS.filter((d) => !apiNames.has(d.name.toLowerCase())).map((d, i) => ({
    ...d,
    reihenfolge: source.length + i + 1,
  }));
  const all = [...source, ...filler].sort((a, b) => a.reihenfolge - b.reihenfolge);
  return all.map((b) => ({
    ...b,
    einsatzCount: (b.einsaetze ?? []).length,
    totalMinutes: (b.einsaetze ?? []).reduce((sum) => sum + 15, 0),
  }));
}

export function LeistungsplanungKlientenTab({ patientId }: LeistungsplanungKlientenTabProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({});

  const { data: planungen, isLoading: planungenLoading } = useLeistungsplanungen(patientId);
  const activePlan = planungen?.[0];
  const planId = activePlan?.id ?? "";

  const { data: apiBlocks, isLoading: blocksLoading } = useLpBlocks(patientId, planId);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const blocks = useMemo(() => buildBlockList(apiBlocks), [apiBlocks]);

  const handleToggleBlock = (blockId: string) => {
    setExpandedBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const handlePlanCreated = () => {
    setShowCreateModal(false);
  };

  if (planungenLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px] gap-3">
        <Spinner size="lg" />
        <span className="text-sm text-gray-500">Lade Leistungsplanung...</span>
      </div>
    );
  }

  if (!activePlan) {
    return (
      <>
        <EmptyState
          emptyStateType="first-use"
          icon={Plus}
          title="Kein Leistungsplan vorhanden"
          description="Lege einen neuen Leistungsplan an, um Einsätze zu planen und das Budget zu überwachen."
          action={{
            label: "+ Plan",
            onClick: () => setShowCreateModal(true),
          }}
        />
        <CreatePlanModal
          patientId={patientId}
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handlePlanCreated}
        />
      </>
    );
  }

  return (
    <div className="flex gap-4 min-h-0">
      <div className="flex-[3] space-y-3">
        {blocksLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          blocks.map((block) => {
            const isExpanded = !!expandedBlocks[block.id];
            return (
              <div
                key={block.id}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => handleToggleBlock(block.id)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors min-h-[44px]"
                  aria-expanded={isExpanded}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Clock className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="font-semibold text-sm text-gray-900">{block.name}</span>
                    <span className="text-xs text-gray-500">
                      {block.zeitfensterStart}–{block.zeitfensterEnd}
                    </span>
                    {!isExpanded && block.einsatzCount > 0 && (
                      <span className="text-xs text-gray-400 ml-2">
                        {block.einsatzCount} {block.einsatzCount === 1 ? "Einsatz" : "Einsätze"}
                        {block.totalMinutes > 0 && <> · {block.totalMinutes} min</>}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      className="h-[44px] px-3 text-xs text-[var(--brand-ink)] font-medium
                        hover:bg-[var(--brand-mist)] rounded-md transition-colors flex items-center gap-1"
                      aria-label={`Einsatz zu ${block.name} hinzufügen`}
                    >
                      <Plus className="h-3 w-3" />
                      Einsatz
                    </button>
                    <ChevronDown
                      className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 py-3 border-t border-gray-100">
                    {block.einsatzCount === 0 ? (
                      <p className="text-sm text-gray-400 py-4 text-center">
                        Noch keine Einsätze. Klicke auf &quot;+ Einsatz&quot; um Leistungen aus dem
                        Pool zuzuweisen.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(block.einsaetze ?? []).map((einsatz: LpEinsatz) => {
                          const days = wochentageFromBitmask(einsatz.wochentagBitmask);
                          return (
                            <div
                              key={einsatz.id}
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-gray-900">
                                    {einsatz.leistungskomplexId ?? "Einsatz"}
                                  </span>
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                                    {einsatz.sgbParagraf ?? "SGB XI"}
                                  </span>
                                </div>
                                {einsatz.wunschzeit && (
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    Wunschzeit: {einsatz.wunschzeit}{" "}
                                    <span className="text-[10px]">
                                      ({einsatz.wunschzeitTyp === "fix" ? "fix" : "flexibel"})
                                    </span>
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((label, i) => {
                                  const active = days.includes(i);
                                  return (
                                    <span
                                      key={label}
                                      className={`inline-block w-6 h-6 leading-6 text-center rounded-full text-[10px] font-medium ${
                                        active
                                          ? "bg-[var(--brand-mist)] text-[var(--brand-ink)]"
                                          : "text-gray-300"
                                      }`}
                                    >
                                      {label}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="flex-1 min-w-[240px] max-w-[300px] shrink-0">
        <BudgetSidebar patientId={patientId} year={currentYear} month={currentMonth} />
      </div>
    </div>
  );
}

function wochentageFromBitmask(mask: number): number[] {
  const days: number[] = [];
  for (let i = 0; i < 7; i++) {
    if (mask & (1 << i)) days.push(i);
  }
  return days;
}
