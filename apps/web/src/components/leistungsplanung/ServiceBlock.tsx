"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { ClipboardList } from "lucide-react";
import { useCallback, useId, useState } from "react";
import { WunschzeitInput, type WunschzeitTyp } from "./WunschzeitInput";

export interface ServiceBlockEinsatz {
  id: string;
  sgbParagraf: string;
  leistungskomplexId: string | null;
  leistungskomplexNr?: string;
  leistungsname?: string;
  minutes?: number;
  wochentagBitmask: number;
  wunschzeit: string | null;
  wunschzeitTyp: WunschzeitTyp;
  reihenfolge: number;
}

export interface LeistungsplanungBlock {
  id: string;
  name: string;
  zeitfensterStart: string;
  zeitfensterEnd: string;
  reihenfolge: number;
  isCustom: boolean;
  einsaetze: ServiceBlockEinsatz[];
}

export type ServiceBlockState = "default" | "aktiv" | "override" | "fix" | "collapsed" | "edit";

export interface ServiceBlockProps {
  block: LeistungsplanungBlock;
  state: ServiceBlockState;
  onStateChange?: (state: ServiceBlockState) => void;
  onUpdate?: (block: LeistungsplanungBlock) => void;
  onAddEinsatz?: (blockId: string) => void;
  onRemoveEinsatz?: (blockId: string, einsatzId: string) => void;
  onEinsatzChange?: (blockId: string, einsatz: ServiceBlockEinsatz) => void;
}

const WOCHENTAGE_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function wochentagBitmaskToArray(mask: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < 7; i++) {
    if (mask & (1 << i)) result.push(i);
  }
  return result;
}

function wochentagArrayToBitmask(days: number[]): number {
  return days.reduce((mask, day) => mask | (1 << day), 0);
}

export function ServiceBlock({
  block,
  state,
  onStateChange,
  onUpdate,
  onAddEinsatz,
  onRemoveEinsatz,
  onEinsatzChange,
}: ServiceBlockProps) {
  const [editName, setEditName] = useState(block.name);
  const [editStart, setEditStart] = useState(block.zeitfensterStart);
  const [editEnd, setEditEnd] = useState(block.zeitfensterEnd);
  const headerId = useId();

  const isCollapsed = state === "collapsed";
  const isEditing = state === "edit";
  const isOverride = state === "override";
  const hasFixEinsatz = state === "fix" || block.einsaetze.some((e) => e.wunschzeitTyp === "fix");

  const toggleCollapse = useCallback(() => {
    onStateChange?.(isCollapsed ? "default" : "collapsed");
  }, [isCollapsed, onStateChange]);

  const handleSaveEdit = useCallback(() => {
    onUpdate?.({ ...block, name: editName, zeitfensterStart: editStart, zeitfensterEnd: editEnd });
    onStateChange?.("default");
  }, [block, editName, editStart, editEnd, onUpdate, onStateChange]);

  const handleCancelEdit = useCallback(() => {
    setEditName(block.name);
    setEditStart(block.zeitfensterStart);
    setEditEnd(block.zeitfensterEnd);
    onStateChange?.("default");
  }, [block, onStateChange]);

  const handleWochentagToggle = useCallback(
    (einsatz: ServiceBlockEinsatz, dayIndex: number) => {
      const currentDays = wochentagBitmaskToArray(einsatz.wochentagBitmask);
      const newDays = currentDays.includes(dayIndex)
        ? currentDays.filter((d) => d !== dayIndex)
        : [...currentDays, dayIndex].sort();
      onEinsatzChange?.(block.id, {
        ...einsatz,
        wochentagBitmask: wochentagArrayToBitmask(newDays),
      });
    },
    [block.id, onEinsatzChange]
  );

  const handleWunschzeitChange = useCallback(
    (einsatz: ServiceBlockEinsatz, wunschzeit: string) => {
      onEinsatzChange?.(block.id, { ...einsatz, wunschzeit });
    },
    [block.id, onEinsatzChange]
  );

  const handleWunschzeitTypChange = useCallback(
    (einsatz: ServiceBlockEinsatz, typ: WunschzeitTyp) => {
      onEinsatzChange?.(block.id, { ...einsatz, wunschzeitTyp: typ });
    },
    [block.id, onEinsatzChange]
  );

  const stateBorderClass = (() => {
    if (isOverride) return "border-l-amber-500";
    if (hasFixEinsatz) return "border-l-orange-400";
    if (state === "aktiv") return "border-l-[var(--brand-ink)]";
    return "border-l-gray-200";
  })();

  const stateBarBg = (() => {
    if (isOverride) return "bg-amber-100";
    if (hasFixEinsatz) return "bg-orange-50";
    if (state === "aktiv") return "bg-[var(--brand-mist)]";
    return "bg-gray-50";
  })();

  const hasEinsaetze = block.einsaetze.length > 0;

  return (
    <section
      className={`bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden border-l-4 ${stateBorderClass}`}
      aria-labelledby={headerId}
    >
      <div className={`flex items-center justify-between px-4 py-3 ${stateBarBg}`}>
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={toggleCollapse}
            className="h-[44px] w-[44px] flex items-center justify-center rounded
              hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-[var(--form-ring)] shrink-0"
            aria-label={isCollapsed ? "Block ausklappen" : "Block einklappen"}
            aria-expanded={!isCollapsed}
          >
            <svg
              className={`h-5 w-5 text-gray-500 transition-transform duration-200 ${isCollapsed ? "" : "rotate-90"}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="min-w-0">
            {isEditing ? (
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-[44px] w-[140px] rounded-md border px-2.5 text-sm
                    border-[var(--form-border)] bg-[var(--form-bg)] text-[var(--form-text)]
                    focus:outline-none focus:ring-2 focus:ring-[var(--form-ring)]
                    focus:border-[var(--form-border-focus)]"
                  aria-label="Blockname"
                />
                <input
                  type="text"
                  value={editStart}
                  onChange={(e) => setEditStart(e.target.value)}
                  className="h-[44px] w-[80px] rounded-md border px-2.5 text-sm
                    border-[var(--form-border)] bg-[var(--form-bg)] text-[var(--form-text)]
                    focus:outline-none focus:ring-2 focus:ring-[var(--form-ring)]
                    focus:border-[var(--form-border-focus)]"
                  placeholder="Start"
                  aria-label="Zeitfenster Start"
                />
                <span className="text-gray-400">–</span>
                <input
                  type="text"
                  value={editEnd}
                  onChange={(e) => setEditEnd(e.target.value)}
                  className="h-[44px] w-[80px] rounded-md border px-2.5 text-sm
                    border-[var(--form-border)] bg-[var(--form-bg)] text-[var(--form-text)]
                    focus:outline-none focus:ring-2 focus:ring-[var(--form-ring)]
                    focus:border-[var(--form-border-focus)]"
                  placeholder="Ende"
                  aria-label="Zeitfenster Ende"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <h3 id={headerId} className="font-semibold text-gray-900 text-sm truncate">
                  {block.name}
                </h3>
                <span className="text-xs text-gray-500 shrink-0">
                  {block.zeitfensterStart}–{block.zeitfensterEnd}
                </span>
                {block.isCustom && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    Angepasst
                  </span>
                )}
                {hasFixEinsatz && !isOverride && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                    Fix
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="h-[44px] min-w-[44px] px-3 bg-[var(--brand-ink)] text-white rounded-md text-sm font-medium
                  hover:bg-[var(--brand-slate)] transition-colors
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]"
              >
                Speichern
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="h-[44px] min-w-[44px] px-3 border border-gray-200 rounded-md text-sm text-gray-600
                  hover:bg-gray-50 transition-colors
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]"
              >
                Abbrechen
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onAddEinsatz?.(block.id)}
                className="h-[44px] min-w-[44px] px-3 text-sm text-[var(--brand-ink)] font-medium
                  hover:bg-[var(--brand-mist)] rounded-md transition-colors
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]"
                aria-label={`Einsatz zu ${block.name} hinzufügen`}
              >
                + Einsatz
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditName(block.name);
                  setEditStart(block.zeitfensterStart);
                  setEditEnd(block.zeitfensterEnd);
                  onStateChange?.("edit");
                }}
                className="h-[44px] w-[44px] flex items-center justify-center rounded
                  hover:bg-gray-100 transition-colors
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]"
                aria-label={`${block.name} bearbeiten`}
              >
                <svg
                  className="h-4 w-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {!isCollapsed && (
        <div className="px-4 py-3 border-t border-gray-100">
          {!hasEinsaetze ? (
            <EmptyState
              icon={ClipboardList}
              title="Keine Einsätze"
              description={`Fügen Sie Einsätze zu "${block.name}" hinzu.`}
            />
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full text-sm" aria-label={`Einsätze für ${block.name}`}>
                <thead className="sr-only">
                  <tr>
                    <th>Leistung</th>
                    <th>SGB</th>
                    <th>Wochentage</th>
                    <th>Wunschzeit</th>
                    <th>Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {block.einsaetze.map((einsatz) => {
                    const selectedDays = wochentagBitmaskToArray(einsatz.wochentagBitmask);
                    return (
                      <tr key={einsatz.id} className="group hover:bg-gray-50 transition-colors">
                        <td className="py-2.5 pr-3 min-w-[160px]">
                          <div className="font-medium text-gray-900 truncate max-w-[200px]">
                            {einsatz.leistungskomplexNr && (
                              <span className="text-gray-400 mr-1">
                                {einsatz.leistungskomplexNr}
                              </span>
                            )}
                            {einsatz.leistungsname || "LK"}
                          </div>
                          {einsatz.minutes !== undefined && (
                            <div className="text-xs text-gray-500">{einsatz.minutes} min</div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                            {einsatz.sgbParagraf}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="flex items-center gap-0.5" aria-label="Wochentage">
                            {WOCHENTAGE_LABELS.map((label, idx) => {
                              const isSelected = selectedDays.includes(idx);
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  onClick={() => handleWochentagToggle(einsatz, idx)}
                                  className={`h-[44px] w-[44px] flex items-center justify-center rounded-full text-xs font-medium
                                    transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]
                                    ${
                                      isSelected
                                        ? "bg-[var(--brand-ink)] text-white"
                                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                                    }`}
                                  aria-label={WOCHENTAGE_LABELS[idx]}
                                  aria-pressed={isSelected}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <WunschzeitInput
                            value={einsatz.wunschzeit ?? ""}
                            wunschzeitTyp={einsatz.wunschzeitTyp}
                            onChange={(val) => handleWunschzeitChange(einsatz, val)}
                            onTypChange={(typ) => handleWunschzeitTypChange(einsatz, typ)}
                          />
                        </td>
                        <td className="py-2.5">
                          <button
                            type="button"
                            onClick={() => onRemoveEinsatz?.(block.id, einsatz.id)}
                            className="h-[44px] w-[44px] flex items-center justify-center rounded
                              text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors
                              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)]"
                            aria-label={`Einsatz ${einsatz.leistungsname || einsatz.sgbParagraf} entfernen`}
                          >
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
