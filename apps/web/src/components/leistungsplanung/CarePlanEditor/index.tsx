"use client";

import type React from "react";
import { useState, useCallback } from "react";
import type {
  LeistungItem,
  LeistungIntervall,
  LeistungskomplexItem,
} from "@/lib/api/leistungsplanung";
import { LeistungItemRow } from "./LeistungItemRow";
import { Button } from "@/components/atoms/Button";

interface CarePlanEditorProps {
  leistungen: LeistungItem[];
  lkItems: LeistungskomplexItem[];
  onChange: (leistungen: LeistungItem[]) => void;
  disabled?: boolean;
}

const DEFAULT_INTERVALL: LeistungIntervall = {
  wochentage: [],
  zeitVon: "08:00",
  zeitBis: "10:00",
  frequenz: 1,
  frequenzEinheit: "woechentlich",
};

function newItem(lkItems: LeistungskomplexItem[]): LeistungItem {
  return {
    id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lkId: lkItems[0]?.id ?? "",
    lk: lkItems[0],
    intervall: { ...DEFAULT_INTERVALL },
  };
}

export const CarePlanEditor: React.FC<CarePlanEditorProps> = ({
  leistungen,
  lkItems,
  onChange,
  disabled = false,
}) => {
  const handleUpdate = useCallback(
    (
      id: string,
      updates: Partial<
        LeistungItem & { intervall: Partial<LeistungIntervall> }
      >,
    ) => {
      onChange(
        leistungen.map((item) => {
          if (item.id !== id) return item;
          const { intervall: intervallPatch, ...rest } = updates;
          return {
            ...item,
            ...rest,
            intervall: intervallPatch
              ? { ...item.intervall, ...intervallPatch }
              : item.intervall,
          };
        }),
      );
    },
    [leistungen, onChange],
  );

  const handleDelete = useCallback(
    (id: string) => {
      onChange(leistungen.filter((item) => item.id !== id));
    },
    [leistungen, onChange],
  );

  const handleAdd = () => {
    onChange([...leistungen, newItem(lkItems)]);
  };

  return (
    <div className="space-y-3">
      {leistungen.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 p-6 text-center">
          <p className="text-body text-slate-500 dark:text-slate-400">
            Noch keine Leistungen geplant.
          </p>
        </div>
      ) : (
        leistungen.map((item) => (
          <LeistungItemRow
            key={item.id}
            item={item}
            lkItems={lkItems}
            editable={!disabled}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))
      )}

      {!disabled && (
        <Button
          variant="secondary"
          size="md"
          fullWidth
          onClick={handleAdd}
          type="button"
        >
          + Leistung hinzufügen
        </Button>
      )}
    </div>
  );
};

CarePlanEditor.displayName = "CarePlanEditor";
