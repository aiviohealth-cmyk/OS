"use client";

import {
  useCreatePflegegradVerlauf,
  usePflegegradVerlauf,
  useUpdatePflegegradVerlauf,
} from "@/hooks/usePflegegradVerlauf";
import {
  type PflegeGrad,
  type PflegegradVerlauf as PflegegradVerlaufType,
  formatPflegeGrad,
} from "@/lib/api/stammdaten";
import { useState } from "react";

interface PflegegradVerlaufProps {
  patientId: string;
}

const PFLEGEGRAD_OPTIONS: { value: PflegeGrad; label: string }[] = [
  { value: "pg0", label: "Kein Pflegegrad" },
  { value: "pg1", label: "Pflegegrad 1" },
  { value: "pg2", label: "Pflegegrad 2" },
  { value: "pg3", label: "Pflegegrad 3" },
  { value: "pg4", label: "Pflegegrad 4" },
  { value: "pg5", label: "Pflegegrad 5" },
];

export function PflegegradVerlauf({ patientId }: PflegegradVerlaufProps) {
  const { data: verlaufList, isLoading, error, refetch } = usePflegegradVerlauf(patientId);
  const createMutation = useCreatePflegegradVerlauf(patientId);
  const updateMutation = useUpdatePflegegradVerlauf(patientId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedGrad, setSelectedGrad] = useState<PflegeGrad>("pg0");
  const [gueltigAb, setGueltigAb] = useState("");
  const [gueltigBis, setGueltigBis] = useState("");

  const handleOpenModal = (entry?: PflegegradVerlaufType) => {
    if (entry) {
      setEditingId(entry.id);
      setSelectedGrad(entry.pflegeGrad);
      setGueltigAb(entry.gueltigAb || "");
      setGueltigBis(entry.gueltigBis || "");
    } else {
      setEditingId(null);
      setSelectedGrad("pg0");
      setGueltigAb(new Date().toISOString().split("T")[0]!);
      setGueltigBis("");
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          verlaufId: editingId,
          data: {
            pflegeGrad: selectedGrad,
            gueltigAb,
            gueltigBis: gueltigBis || null,
          },
        });
      } else {
        await createMutation.mutateAsync({
          pflegeGrad: selectedGrad,
          gueltigAb,
          gueltigBis: gueltigBis || null,
        });
      }
      handleCloseModal();
      refetch();
    } catch (error) {
      console.error("Failed to save Pflegegrad-Verlauf:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-ink)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-danger-800 bg-danger-100 p-3 rounded-lg">
        Fehler beim Laden der Pflegegrad-Historie
      </div>
    );
  }

  const sortedList = [...(verlaufList || [])].sort(
    (a, b) => new Date(b.gueltigAb).getTime() - new Date(a.gueltigAb).getTime()
  );

  const today = new Date().toISOString().split("T")[0]!;
  const isAktuell = (entry: PflegegradVerlaufType) =>
    entry.gueltigAb <= today && (entry.gueltigBis === null || entry.gueltigBis >= today);

  return (
    <div className="space-y-3">
      {/* Header with add button */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Pflegegrad-Verlauf</h3>
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px]"
          aria-label="Pflegegrad hinzufügen"
        >
          <span className="text-lg leading-none">+</span>
        </button>
      </div>

      {/* List */}
      {sortedList.length === 0 ? (
        <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
          Noch keine Einträge vorhanden
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pflegegrad
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gültig ab
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gültig bis
                </th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedList.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={[
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                        isAktuell(entry)
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800",
                      ].join(" ")}
                    >
                      {formatPflegeGrad(entry.pflegeGrad)}
                      {isAktuell(entry) && " (aktuell)"}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {new Date(entry.gueltigAb).toLocaleDateString("de-DE")}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {entry.gueltigBis
                      ? new Date(entry.gueltigBis).toLocaleDateString("de-DE")
                      : "aktuell"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      type="button"
                      onClick={() => handleOpenModal(entry)}
                      className="text-[var(--brand-ink)] hover:text-[var(--brand-ink)]"
                    >
                      Bearbeiten
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <form onSubmit={handleSubmit}>
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingId ? "Eintrag bearbeiten" : "Neuer Eintrag"}
                </h3>
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <label
                    htmlFor="pflegegrad-select"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Pflegegrad *
                  </label>
                  <select
                    id="pflegegrad-select"
                    value={selectedGrad}
                    onChange={(e) => setSelectedGrad(e.target.value as PflegeGrad)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                    required
                  >
                    {PFLEGEGRAD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="gueltig-ab-input"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Gültig ab *
                  </label>
                  <input
                    id="gueltig-ab-input"
                    type="date"
                    value={gueltigAb}
                    onChange={(e) => setGueltigAb(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="gueltig-bis-input"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Gültig bis
                  </label>
                  <input
                    id="gueltig-bis-input"
                    type="date"
                    value={gueltigBis}
                    onChange={(e) => setGueltigBis(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                    placeholder="Leer lassen für aktuell"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Leer lassen, wenn dies der aktuelle Pflegegrad ist
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-gray-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-lg hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Speichere..."
                    : "Speichern"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
