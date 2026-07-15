"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  createKostentraegerEigenanteil,
  updateKostentraegerEigenanteil,
  deleteKostentraegerEigenanteil,
  type KostentraegerEigenanteil,
  type KostentraegerEigenanteilInput,
} from "@/lib/api/leistungsplanung";
import { Dialog } from "@/components/ui/Dialog";
import { getKostentraegerList, type KostentraegerListItem } from "@/lib/api/stammdaten";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface KostentraegerPopupProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  editingItem: KostentraegerEigenanteil | null;
  existingItems: KostentraegerEigenanteil[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function totalPercentage(
  items: KostentraegerEigenanteil[],
  excludeId: string | null,
  currentValue: number
): number {
  const others = items
    .filter((i) => i.id !== excludeId && i.splitType === "percentage")
    .reduce((sum, i) => sum + i.splitValue, 0);
  return others + currentValue;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function KostentraegerPopup({
  isOpen,
  onClose,
  patientId,
  editingItem,
  existingItems,
}: KostentraegerPopupProps) {
  const isEditing = !!editingItem;

  const [kostentraegerId, setKostentraegerId] = useState("");
  const [splitType, setSplitType] = useState<"percentage" | "threshold">("percentage");
  const [splitValue, setSplitValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen intentionally resets form on dialog re-open
  useEffect(() => {
    if (editingItem) {
      setKostentraegerId(editingItem.kostentraegerId);
      setSplitType(editingItem.splitType);
      setSplitValue(String(editingItem.splitValue));
    } else {
      setKostentraegerId("");
      setSplitType("percentage");
      setSplitValue("");
    }
    setError(null);
  }, [editingItem, isOpen]);

  const { data: kostentraegerList, isLoading: isKtLoading } = useQuery<KostentraegerListItem[]>({
    queryKey: ["kostentraeger-list"],
    queryFn: () => getKostentraegerList(),
    enabled: isOpen,
  });

  function validate(): string | null {
    if (!kostentraegerId) return "Bitte einen Kostenträger auswählen.";
    const num = Number.parseFloat(splitValue);
    if (Number.isNaN(num) || num < 0) return "Bitte einen gültigen Wert eingeben.";
    if (splitType === "percentage") {
      const total = totalPercentage(existingItems, editingItem?.id ?? null, num);
      if (total !== 100) {
        return `Gesamtsumme Prozent beträgt ${total}% – muss genau 100% ergeben.`;
      }
    }
    return null;
  }

  async function handleSave() {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input: KostentraegerEigenanteilInput = {
        kostentraegerId,
        splitType,
        splitValue: Number.parseFloat(splitValue),
      };
      if (isEditing && editingItem) {
        await updateKostentraegerEigenanteil(patientId, editingItem.id, input);
      } else {
        await createKostentraegerEigenanteil(patientId, input);
      }
      onClose();
    } catch {
      setError("Speichern fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingItem) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteKostentraegerEigenanteil(patientId, editingItem.id);
      onClose();
    } catch {
      setError("Löschen fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setDeleting(false);
    }
  }

  const numValue = Number.parseFloat(splitValue) || 0;
  const percentTotal =
    splitType === "percentage"
      ? totalPercentage(existingItems, editingItem?.id ?? null, numValue)
      : null;
  const percentError =
    percentTotal !== null && splitValue !== "" && percentTotal !== 100
      ? `Gesamtsumme: ${percentTotal}% (muss 100% ergeben)`
      : null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Kostenträger bearbeiten" : "Kostenträger hinzufügen"}
      size="sm"
      footer={
        <div className="flex items-center gap-2 justify-between">
          {isEditing ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting || saving}
              className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50 min-h-[44px] px-3"
            >
              {deleting ? "Wird gelöscht…" : "Löschen"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || deleting}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-700 disabled:opacity-50 min-h-[44px]"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || deleting || !kostentraegerId}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 min-h-[44px]"
            >
              {saving ? "Wird gespeichert…" : "Speichern"}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 py-1">
        {/* Kostenträger Selector */}
        <div className="space-y-1.5">
          <label htmlFor="kt-select" className="block text-sm font-medium text-gray-700">
            Kostenträger
          </label>
          {isKtLoading ? (
            <div className="h-10 bg-gray-100 rounded-lg animate-pulse" />
          ) : (
            <select
              id="kt-select"
              value={kostentraegerId}
              onChange={(e) => setKostentraegerId(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Bitte auswählen…</option>
              {kostentraegerList?.map((kt) => (
                <option key={kt.id} value={kt.id}>
                  {kt.name}
                  {kt.ikNummer ? ` (IK: ${kt.ikNummer})` : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Split Typ */}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-gray-700">Typ</span>
          <div className="flex gap-3">
            {(["percentage", "threshold"] as const).map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer min-h-[44px]">
                <input
                  type="radio"
                  name="split-type"
                  value={type}
                  checked={splitType === type}
                  onChange={() => {
                    setSplitType(type);
                    setSplitValue("");
                    setError(null);
                  }}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700">
                  {type === "percentage" ? "Prozent" : "Schwellenwert (€)"}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Split Value */}
        <div className="space-y-1.5">
          <label htmlFor="split-value" className="block text-sm font-medium text-gray-700">
            {splitType === "percentage" ? "Anteil (%)" : "Schwellenwert (€)"}
          </label>
          <input
            id="split-value"
            type="number"
            min="0"
            max={splitType === "percentage" ? "100" : undefined}
            step={splitType === "percentage" ? "1" : "0.01"}
            value={splitValue}
            onChange={(e) => {
              setSplitValue(e.target.value);
              setError(null);
            }}
            placeholder={splitType === "percentage" ? "z.B. 30" : "z.B. 500.00"}
            className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {/* Live percent total indicator */}
          {percentError && (
            <output className="text-[11px] text-amber-600 font-medium block">{percentError}</output>
          )}
          {percentTotal === 100 && splitValue !== "" && (
            <output className="text-[11px] text-emerald-600 font-medium block">
              Gesamtsumme: 100% ✓
            </output>
          )}
        </div>

        {/* Global Error */}
        {error && (
          <div
            className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700"
            role="alert"
          >
            {error}
          </div>
        )}
      </div>
    </Dialog>
  );
}
