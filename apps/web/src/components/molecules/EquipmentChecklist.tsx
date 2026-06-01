"use client";

import React, { useState, useEffect } from "react";
import { useToast } from "../ui/Toaster";

type EquipmentType =
  | "wheelchair"
  | "walker"
  | "bed"
  | "commode"
  | "shower_chair"
  | "hospital_bed"
  | "oxygen_equipment"
  | "suction_equipment"
  | "other";

type EquipmentStatus = "present" | "applied" | "missing";

interface EquipmentItem {
  id?: string;
  equipmentType: EquipmentType;
  status: EquipmentStatus;
  notes?: string | null;
}

interface EquipmentChecklistProps {
  clientId: string;
  initialItems?: EquipmentItem[];
  onSave?: (items: EquipmentItem[]) => void;
}

const EQUIPMENT_TYPES: { type: EquipmentType; label: string }[] = [
  { type: "wheelchair", label: "Rollstuhl" },
  { type: "walker", label: "Gehhilfe" },
  { type: "bed", label: "Bett" },
  { type: "commode", label: "Toilettenstuhl" },
  { type: "shower_chair", label: "Duschsitz" },
  { type: "hospital_bed", label: "Krankenhausbett" },
  { type: "oxygen_equipment", label: "Sauerstoffgerät" },
  { type: "suction_equipment", label: "Absauggerät" },
  { type: "other", label: "Sonstige" },
];

const STATUS_COLORS: Record<EquipmentStatus, string> = {
  present: "bg-green-100 text-green-800 border-green-300",
  applied: "bg-gray-100 text-[var(--brand-slate)] border-gray-300",
  missing: "bg-red-100 text-red-800 border-red-300",
};

const STATUS_LABELS: Record<EquipmentStatus, string> = {
  present: "Vorhanden",
  applied: "Angewendet",
  missing: "Fehlend",
};

export function EquipmentChecklist({
  clientId,
  initialItems = [],
  onSave,
}: EquipmentChecklistProps) {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (initialItems.length > 0) {
      setItems(initialItems);
    } else {
      loadChecklist();
    }
  }, [initialItems]);

  const loadChecklist = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientId}/equipment-checklist`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch (error) {
      console.error("Failed to load equipment checklist:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = (type: EquipmentType, status: EquipmentStatus) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.equipmentType === type);
      if (existing) {
        return prev.map((i) => (i.equipmentType === type ? { ...i, status } : i));
      }
      return [...prev, { equipmentType: type, status }];
    });
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientId}/equipment-checklist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ id, equipmentType, status, notes }) => ({
            equipmentType,
            status,
            notes,
          })),
        }),
      });
      if (res.ok) {
        toast.success("Hilfsmittel-Checkliste wurde gespeichert.");
        onSave?.(items);
      } else {
        throw new Error("Save failed");
      }
    } catch (error) {
      toast.error("Speichern fehlgeschlagen.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && items.length === 0) {
    return <div className="p-4 text-center text-gray-500">Lade Hilfsmittel...</div>;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-gray-900">Hilfsmittel-Checkliste</h3>
      <div className="space-y-2">
        {EQUIPMENT_TYPES.map(({ type, label }) => {
          const item = items.find((i) => i.equipmentType === type);
          const status = item?.status || "missing";

          return (
            <div
              key={type}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-lg gap-2"
            >
              <span className="text-sm font-medium text-gray-700 flex-shrink-0">{label}</span>
              <div className="flex gap-1">
                {(["present", "applied", "missing"] as EquipmentStatus[]).map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => updateStatus(type, statusOption)}
                    className={`px-3 py-1.5 text-xs sm:text-sm rounded-md border transition-colors min-w-[72px] sm:min-w-[88px] ${
                      status === statusOption
                        ? STATUS_COLORS[statusOption]
                        : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {STATUS_LABELS[statusOption]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={handleSave}
        disabled={loading}
        className="w-full sm:w-auto px-4 py-2 bg-[var(--brand-ink)] text-white rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "Speichere..." : "Speichern"}
      </button>
    </div>
  );
}
