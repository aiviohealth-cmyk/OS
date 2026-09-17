"use client";

import { useState, useEffect, useCallback } from "react";
import {
  type Icd10Entry,
  getIcd10Codes,
  createIcd10Code,
  updateIcd10Code,
  deleteIcd10Code,
} from "@/lib/api/admin";
import { ConfirmationDialog } from "@/components/admin/ConfirmationDialog";
import { StatusPill } from "@/components/ui/StatusPill";
import { toast } from "@/components/ui/Toaster";

type Icd10FormState = Omit<Icd10Entry, "code"> & { code?: string };

const emptyIcd10: Icd10FormState = {
  code: "",
  beschreibung: "",
  beschreibungEn: "",
  kapitel: "",
  status: "active",
};

export default function Icd10Page() {
  const [entries, setEntries] = useState<Icd10Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<Icd10Entry | null>(null);
  const [formData, setFormData] = useState<Icd10FormState>(emptyIcd10);
  const [isSaving, setIsSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState("");

  const limit = 20;

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getIcd10Codes({ page, limit, q: searchDebounce });
      setEntries(result.items);
      setTotal(result.total);
    } catch (error) {
      console.error("Failed to load ICD-10 codes:", error);
      toast.error("ICD-10-Codes konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [page, searchDebounce]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(searchQuery);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleOpenCreate = () => {
    setSelectedEntry(null);
    setFormData(emptyIcd10);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (entry: Icd10Entry) => {
    setSelectedEntry(entry);
    setFormData({
      beschreibung: entry.beschreibung,
      beschreibungEn: entry.beschreibungEn || "",
      kapitel: entry.kapitel || "",
      status: entry.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (selectedEntry) {
        await updateIcd10Code(selectedEntry.code, formData);
        toast.success("Code aktualisiert.");
      } else {
        await createIcd10Code({ ...formData, code: formData.code ?? "" } as Icd10Entry);
        toast.success("Neuer Code erstellt.");
      }
      setIsModalOpen(false);
      loadEntries();
    } catch (error) {
      console.error("Failed to save ICD-10 code:", error);
      toast.error("Speichern fehlgeschlagen.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (entry: Icd10Entry) => {
    setSelectedEntry(entry);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedEntry) return;
    setIsSaving(true);
    try {
      await deleteIcd10Code(selectedEntry.code);
      toast.success("Code auf deprecated gesetzt.");
      setIsDeleteDialogOpen(false);
      loadEntries();
    } catch (error) {
      console.error("Failed to delete ICD-10 code:", error);
      toast.error("Löschen fehlgeschlagen.");
    } finally {
      setIsSaving(false);
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-brand-ink">ICD-10 Codes</h2>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-brand-ink text-white rounded hover:bg-brand-slate transition-colors"
        >
          + Neuer Code
        </button>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Suchen (Code, Beschreibung, Kapitel)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-[44px] px-4 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
          aria-label="Suche"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-brand-mist overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead className="bg-brand-mist">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Code</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">
                Beschreibung
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Kapitel</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Status</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-brand-ink">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-brand-slate">
                  Lade Daten...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-brand-slate">
                  {searchDebounce
                    ? `Keine Treffer für "${searchDebounce}".`
                    : "Keine Einträge gefunden."}
                  {searchDebounce && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchDebounce("");
                      }}
                      className="ml-2 underline text-brand-ink hover:text-brand-slate"
                    >
                      Zurücksetzen
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.code} className="border-t border-brand-mist hover:bg-brand-mist/50">
                  <td className="px-4 py-3 text-sm font-mono text-brand-ink">{entry.code}</td>
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.beschreibung}</td>
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.kapitel || "-"}</td>
                  <td className="px-4 py-3">
                    <StatusPill
                      status={entry.status === "active" ? "active" : "inactive"}
                      size="sm"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(entry)}
                      className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 text-brand-ink hover:text-brand-slate hover:bg-brand-mist rounded transition-colors mr-2"
                      aria-label="Bearbeiten"
                    >
                      <svg
                        role="img"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(entry)}
                      className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 text-danger hover:text-danger/80 hover:bg-danger/10 rounded transition-colors"
                      aria-label="Löschen"
                    >
                      <svg
                        role="img"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center mt-4">
        <p className="text-sm text-brand-slate">
          {total === 0 ? 0 : (page - 1) * limit + 1} bis {Math.min(page * limit, total)} von {total}{" "}
          Einträgen
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-brand-mist rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-brand-mist transition-colors"
          >
            Zurück
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || totalPages === 0}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-brand-mist rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-brand-mist transition-colors"
          >
            Weiter
          </button>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <ConfirmationDialog
        open={isModalOpen}
        title={selectedEntry ? "Code bearbeiten" : "Neuer ICD-10 Code"}
        description={
          selectedEntry
            ? "Code bearbeiten (Code-Wert kann nicht geändert werden)."
            : "Neuen ICD-10 Code erstellen."
        }
        onConfirm={handleSave}
        onCancel={() => setIsModalOpen(false)}
        confirmLabel="Speichern"
        cancelLabel="Abbrechen"
        isSaving={isSaving}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-2">
            {!selectedEntry && (
              <div className="col-span-1 sm:col-span-2">
                <label
                  htmlFor="icd10-code"
                  className="block text-sm font-medium text-brand-ink mb-1"
                >
                  Code *
                </label>
                <input
                  id="icd10-code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
                  placeholder="z.B. A00.0"
                  required
                />
              </div>
            )}
            <div className="col-span-1 sm:col-span-2">
              <label
                htmlFor="icd10-beschreibung"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Beschreibung (DE) *
              </label>
              <textarea
                id="icd10-beschreibung"
                value={formData.beschreibung}
                onChange={(e) => setFormData({ ...formData, beschreibung: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
                rows={3}
                required
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label
                htmlFor="icd10-beschreibung-en"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Beschreibung (EN)
              </label>
              <textarea
                id="icd10-beschreibung-en"
                value={formData.beschreibungEn}
                onChange={(e) => setFormData({ ...formData, beschreibungEn: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
                rows={2}
              />
            </div>
            <div>
              <label
                htmlFor="icd10-kapitel"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Kapitel
              </label>
              <input
                id="icd10-kapitel"
                type="text"
                value={formData.kapitel}
                onChange={(e) => setFormData({ ...formData, kapitel: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              />
            </div>
            <div>
              <label
                htmlFor="icd10-status"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Status
              </label>
              <select
                id="icd10-status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as "active" | "deprecated",
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              >
                <option value="active">aktiv</option>
                <option value="deprecated">deprecated</option>
              </select>
            </div>
          </div>
        </form>
      </ConfirmationDialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={isDeleteDialogOpen}
        title="Code auf deprecated setzen"
        description="Dieser ICD-10-Code wird als deprecated markiert. Betrifft alle Tenants."
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteDialogOpen(false)}
        confirmLabel="Deprecated setzen"
        cancelLabel="Abbrechen"
        isDestructive
        isSaving={isSaving}
      />
    </div>
  );
}
