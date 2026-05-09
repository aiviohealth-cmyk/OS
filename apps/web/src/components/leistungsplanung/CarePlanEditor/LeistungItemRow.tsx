"use client";

import type React from "react";
import { useState } from "react";
import type {
  LeistungItem,
  LeistungIntervall,
  LeistungskomplexItem,
} from "@/lib/api/leistungsplanung";
import { WOCHENTAG_LABELS, FREQUENZ_LABELS } from "@/lib/api/leistungsplanung";
import { WochentageSelector } from "./WochentageSelector";
import { ZeitfensterPicker } from "./ZeitfensterPicker";
import { FrequenzInput } from "./FrequenzInput";
import { LkSelector } from "./LkSelector";
import { Button } from "@/components/atoms/Button";

interface LeistungItemRowProps {
  item: LeistungItem;
  lkItems: LeistungskomplexItem[];
  editable?: boolean;
  onUpdate: (
    id: string,
    updates: Partial<LeistungItem & { intervall: Partial<LeistungIntervall> }>,
  ) => void;
  onDelete: (id: string) => void;
}

export const LeistungItemRow: React.FC<LeistungItemRowProps> = ({
  item,
  lkItems,
  editable = true,
  onUpdate,
  onDelete,
}) => {
  const [expanded, setExpanded] = useState(false);
  const { intervall } = item;
  const lk = item.lk ?? lkItems.find((l) => l.id === item.lkId);

  const updateIntervall = (patch: Partial<LeistungIntervall>) => {
    onUpdate(item.id, { intervall: { ...intervall, ...patch } });
  };

  const selectedDayLabels = intervall.wochentage
    .map((d) => WOCHENTAG_LABELS[d])
    .join(", ");

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
      {/* Summary row — always visible */}
      <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900">
        <div className="flex-1 min-w-0">
          <p className="text-body font-medium text-slate-900 dark:text-slate-50 truncate">
            {lk ? (
              <>
                <span className="font-semibold">{lk.lkNumber}</span> –{" "}
                {lk.bezeichnung}
              </>
            ) : (
              <span className="text-slate-400">Leistungskomplex wählen</span>
            )}
          </p>
          {!expanded && (
            <p className="text-caption text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedDayLabels || "Keine Tage"} · {intervall.frequenz}×{" "}
              {FREQUENZ_LABELS[intervall.frequenzEinheit]}
              {intervall.zeitVon && intervall.zeitBis
                ? ` · ${intervall.zeitVon}–${intervall.zeitBis}`
                : ""}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {editable && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label={expanded ? "Zeile einklappen" : "Zeile bearbeiten"}
              className="text-slate-400"
            >
              {expanded ? "▲" : "▼"}
            </Button>
          )}
          {editable && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(item.id)}
              aria-label="Leistung entfernen"
              className="text-error-500 hover:text-error-700"
            >
              ✕
            </Button>
          )}
        </div>
      </div>

      {/* Expanded editor */}
      {expanded && editable && (
        <div className="border-t border-slate-100 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950 space-y-4">
          <div>
            <p className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
              Leistungskomplex
            </p>
            <LkSelector
              value={item.lkId}
              onChange={(lkId, selected) =>
                onUpdate(item.id, { lkId, lk: selected })
              }
              items={lkItems}
            />
          </div>

          <div>
            <p className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
              Wochentage
            </p>
            <WochentageSelector
              value={intervall.wochentage}
              onChange={(days) => updateIntervall({ wochentage: days })}
            />
          </div>

          <div>
            <p className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
              Zeitfenster
            </p>
            <ZeitfensterPicker
              von={intervall.zeitVon}
              bis={intervall.zeitBis}
              onVonChange={(v) => updateIntervall({ zeitVon: v })}
              onBisChange={(v) => updateIntervall({ zeitBis: v })}
            />
          </div>

          <div>
            <p className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
              Häufigkeit
            </p>
            <FrequenzInput
              frequenz={intervall.frequenz}
              einheit={intervall.frequenzEinheit}
              onFrequenzChange={(v) => updateIntervall({ frequenz: v })}
              onEinheitChange={(v) => updateIntervall({ frequenzEinheit: v })}
            />
          </div>
        </div>
      )}
    </div>
  );
};

LeistungItemRow.displayName = "LeistungItemRow";
