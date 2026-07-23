"use client";

import {
  useAssignLeistung,
  useDeleteEinsatz,
  useRemoveLeistung,
  useUpdateEinsatz,
} from "@/hooks/useEinsaetze";
import type { Einsatz, EinsatzLeistung } from "@/lib/api/einsaetze";
import { useState } from "react";
import { LkCombobox } from "./LkCombobox";
import { WochentagePicker } from "./WochentagePicker";
import { Plus, X } from "lucide-react";

interface EinsatzCardProps {
  einsatz: Einsatz;
  patientId: string;
  bundesland: string;
  onEdit?: (einsatz: Einsatz) => void;
}

export function EinsatzCard({ einsatz, patientId, bundesland, onEdit }: EinsatzCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(einsatz.name);
  const [editedTimeWindow, setEditedTimeWindow] = useState(einsatz.timeWindow);
  const [showLkModal, setShowLkModal] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const updateMutation = useUpdateEinsatz();
  const deleteMutation = useDeleteEinsatz();
  const assignMutation = useAssignLeistung();
  const removeMutation = useRemoveLeistung();

  const handleToggleType = () => {
    updateMutation.mutate({
      einsatzId: einsatz.id,
      data: {
        timeWindowType: einsatz.timeWindowType === "wunsch" ? "pflicht" : "wunsch",
      },
    });
  };

  const handleWochentageChange = (days: number[]) => {
    updateMutation.mutate({
      einsatzId: einsatz.id,
      data: { wochentage: days },
    });
  };

  const handleAddLeistung = (leistung: any) => {
    assignMutation.mutate({
      einsatzId: einsatz.id,
      data: {
        leistungskomplexId: leistung.id,
        leistungskomplexNr: leistung.nr,
        name: leistung.name,
        minutes: leistung.minutes,
        amountCents: leistung.amountCents,
      },
    });
    setShowLkModal(false);
  };

  const handleRemoveLeistung = (leistungId: string) => {
    removeMutation.mutate({
      einsatzId: einsatz.id,
      leistungId,
    });
  };

  const handleDelete = () => {
    if (confirm("Einsatz wirklich löschen?")) {
      deleteMutation.mutate(einsatz.id);
    }
  };

  const timeWindowTypeLabel = einsatz.timeWindowType === "wunsch" ? "Wunschzeit" : "Pflichtzeit";
  const timeWindowTypeColor =
    einsatz.timeWindowType === "wunsch"
      ? "bg-gray-100 text-[var(--brand-slate)]"
      : "bg-orange-100 text-orange-800";

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            {isEditing ? (
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="flex-1 px-2 py-1 border rounded text-sm"
                />
                <input
                  type="text"
                  value={editedTimeWindow}
                  onChange={(e) => setEditedTimeWindow(e.target.value)}
                  className="flex-1 px-2 py-1 border rounded text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    onEdit?.({
                      ...einsatz,
                      name: editedName,
                      timeWindow: editedTimeWindow,
                    });
                  }}
                  className="px-3 py-1 bg-[var(--brand-ink)] text-white rounded text-sm"
                >
                  Speichern
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-semibold text-gray-900">{einsatz.name}</h4>
                <span className="text-gray-500">· {einsatz.timeWindow}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${timeWindowTypeColor}`}>
                  {timeWindowTypeLabel}
                </span>
              </div>
            )}
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowActions(!showActions)}
              className="p-1 hover:bg-gray-100 rounded"
              aria-label="Aktionen"
            >
              <svg
                className="w-5 h-5 text-gray-500"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            {showActions && (
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg border z-10">
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(true);
                      setShowActions(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Umbenennen
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowActions(false)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Splitten
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowActions(false)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Duplizieren
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Löschen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mb-3">
          <WochentagePicker value={einsatz.wochentage} onChange={handleWochentageChange} />
        </div>

        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-700">Leistungskomplexe:</span>
            <button
              type="button"
              onClick={() => setShowLkModal(true)}
              className="text-sm text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium"
            >
              + LK
            </button>
          </div>
          {einsatz.leistungen && einsatz.leistungen.length > 0 ? (
            <ul className="space-y-1">
              {einsatz.leistungen.map((leistung) => (
                <li
                  key={leistung.id}
                  className="flex items-center justify-between text-sm py-1 px-2 bg-gray-50 rounded"
                >
                  <span>
                    {leistung.leistungskomplexNr} · {leistung.name} · {leistung.minutes} min
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveLeistung(leistung.id)}
                    className="text-red-600 hover:text-red-700 ml-2"
                    title="Entfernen"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">Keine Leistungskomplexe hinzugefügt</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="intervall-select" className="text-sm text-gray-700">
            Intervall:
          </label>
          <select
            id="intervall-select"
            value={einsatz.intervall}
            onChange={(e) =>
              updateMutation.mutate({
                einsatzId: einsatz.id,
                data: { intervall: e.target.value as any },
              })
            }
            className="text-sm border rounded px-2 py-1"
          >
            <option value="daily">Täglich</option>
            <option value="custom">Benutzerdefiniert</option>
          </select>
          <button
            type="button"
            onClick={handleToggleType}
            className="ml-auto text-xs text-[var(--brand-ink)] hover:text-[var(--brand-ink)] underline"
          >
            Typ umschalten
          </button>
        </div>
      </div>

      {showLkModal && (
        <LkCombobox
          bundesland={bundesland}
          onSelect={handleAddLeistung}
          onClose={() => setShowLkModal(false)}
          existingLeistungIds={einsatz.leistungen?.map((l) => l.id) || []}
        />
      )}
    </>
  );
}
