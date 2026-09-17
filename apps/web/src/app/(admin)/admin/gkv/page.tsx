"use client";

import { useState, useEffect, useCallback } from "react";
import type { GkvEntry } from "@/lib/api/admin";
import { getGkvDirectory, createGkvEntry, updateGkvEntry, deleteGkvEntry } from "@/lib/api/admin";
import { ConfirmationDialog } from "@/components/admin/ConfirmationDialog";
import { GkvOutdatedHintBanner } from "@/components/admin/GkvOutdatedHintBanner";
import { StatusPill } from "@/components/ui/StatusPill";
import { toast } from "@/components/ui/Toaster";

type GkvFormState = Omit<GkvEntry, "id">;

type GkvType = "BKK" | "AOK" | "TK" | "DAK" | "IKK" | "KKH" | "HEK" | "Sonstige";

const GVK_TYPES: GkvType[] = ["BKK", "AOK", "TK", "DAK", "IKK", "KKH", "HEK", "Sonstige"];

const emptyGkv: GkvFormState = {
  ikNummer: "",
  name: "",
  kurzname: "",
  typ: "Sonstige",
  strasse: "",
  plz: "",
  stadt: "",
  aktiv: true,
};

export default function GkvDirectoryPage() {
  const [entries, setEntries] = useState<GkvEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<GkvEntry | null>(null);
  const [formData, setFormData] = useState<GkvFormState>(emptyGkv);
  const [isSaving, setIsSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState("");

  const limit = 20;

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getGkvDirectory({ page, limit, q: searchDebounce });
      setEntries(result.items);
      setTotal(result.total);
    } catch (error) {
      console.error("Failed to load GKV entries:", error);
      toast.error("GKV-Verzeichnis konnte nicht geladen werden.");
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
    setFormData(emptyGkv);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (entry: GkvEntry) => {
    setSelectedEntry(entry);
    setFormData({
      ikNummer: entry.ikNummer,
      name: entry.name,
      kurzname: entry.kurzname,
      typ: entry.typ,
      strasse: entry.strasse,
      plz: entry.plz,
      stadt: entry.stadt,
      aktiv: entry.aktiv,
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (selectedEntry) {
        await updateGkvEntry(selectedEntry.id, formData);
        toast.success("Eintrag aktualisiert.");
      } else {
        await createGkvEntry(formData);
        toast.success("Neuer Eintrag erstellt.");
      }
      setIsModalOpen(false);
      loadEntries();
    } catch (error) {
      console.error("Failed to save GKV entry:", error);
      toast.error("Speichern fehlgeschlagen.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (entry: GkvEntry) => {
    setSelectedEntry(entry);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedEntry) return;
    setIsSaving(true);
    try {
      await deleteGkvEntry(selectedEntry.id);
      toast.success("Eintrag gelöscht.");
      setIsDeleteDialogOpen(false);
      loadEntries();
    } catch (error) {
      console.error("Failed to delete GKV entry:", error);
      toast.error("Löschen fehlgeschlagen.");
    } finally {
      setIsSaving(false);
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-brand-ink">GKV-Verzeichnis</h2>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-brand-ink text-white rounded hover:bg-brand-slate transition-colors"
        >
          + Neuer Eintrag
        </button>
      </div>

      {/* Outdated Customer Data Hint */}
      <GkvOutdatedHintBanner />

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Suchen (Name, IK-Nummer, Stadt)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-[44px] px-4 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
          aria-label="Suche"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-brand-mist overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-brand-mist">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">IK-Nummer</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Typ</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Stadt</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-brand-ink">Aktiv</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-brand-ink">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-brand-slate">
                  Lade Daten...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-brand-slate">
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
                <tr key={entry.id} className="border-t border-brand-mist hover:bg-brand-mist/50">
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.ikNummer}</td>
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.name}</td>
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.typ}</td>
                  <td className="px-4 py-3 text-sm text-brand-ink">{entry.stadt}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={entry.aktiv ? "active" : "inactive"} size="sm" />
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

      {/* Create/Edit Form Modal */}
      <ConfirmationDialog
        open={isModalOpen}
        title={selectedEntry ? "Eintrag bearbeiten" : "Neuer Eintrag"}
        description={
          selectedEntry ? "Diese Änderung betrifft alle Tenants." : "Neuen GKV-Eintrag erstellen."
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-2 mt-4">
            <div>
              <label
                htmlFor="gkv-ik-nummer"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                IK-Nummer *
              </label>
              <input
                id="gkv-ik-nummer"
                type="text"
                value={formData.ikNummer}
                onChange={(e) => setFormData({ ...formData, ikNummer: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
                required
              />
            </div>
            <div>
              <label htmlFor="gkv-typ" className="block text-sm font-medium text-brand-ink mb-1">
                Typ *
              </label>
              <select
                id="gkv-typ"
                value={formData.typ}
                onChange={(e) => setFormData({ ...formData, typ: e.target.value as GkvType })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              >
                {GVK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label htmlFor="gkv-name" className="block text-sm font-medium text-brand-ink mb-1">
                Name *
              </label>
              <input
                id="gkv-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
                required
              />
            </div>
            <div>
              <label
                htmlFor="gkv-kurzname"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Kurzname
              </label>
              <input
                id="gkv-kurzname"
                type="text"
                value={formData.kurzname}
                onChange={(e) => setFormData({ ...formData, kurzname: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              />
            </div>
            <div>
              <label htmlFor="gkv-aktiv" className="block text-sm font-medium text-brand-ink mb-1">
                Aktiv
              </label>
              <label className="flex items-center min-h-[44px] mt-2 cursor-pointer">
                <input
                  id="gkv-aktiv"
                  type="checkbox"
                  checked={formData.aktiv}
                  onChange={(e) => setFormData({ ...formData, aktiv: e.target.checked })}
                  className="h-5 w-5 text-brand-ink border-brand-mist rounded focus:ring-brand-ink"
                />
                <span className="ml-2 text-sm text-brand-slate">
                  {formData.aktiv ? "Ja" : "Nein"}
                </span>
              </label>
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label
                htmlFor="gkv-strasse"
                className="block text-sm font-medium text-brand-ink mb-1"
              >
                Straße
              </label>
              <input
                id="gkv-strasse"
                type="text"
                value={formData.strasse}
                onChange={(e) => setFormData({ ...formData, strasse: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              />
            </div>
            <div>
              <label htmlFor="gkv-plz" className="block text-sm font-medium text-brand-ink mb-1">
                PLZ
              </label>
              <input
                id="gkv-plz"
                type="text"
                value={formData.plz}
                onChange={(e) => setFormData({ ...formData, plz: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              />
            </div>
            <div>
              <label htmlFor="gkv-stadt" className="block text-sm font-medium text-brand-ink mb-1">
                Stadt
              </label>
              <input
                id="gkv-stadt"
                type="text"
                value={formData.stadt}
                onChange={(e) => setFormData({ ...formData, stadt: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 border border-brand-mist rounded focus:outline-none focus:ring-2 focus:ring-brand-ink"
              />
            </div>
          </div>
        </form>
      </ConfirmationDialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={isDeleteDialogOpen}
        title="Eintrag löschen"
        description="Kasse wird deaktiviert. Betrifft alle Tenants."
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteDialogOpen(false)}
        confirmLabel="Löschen"
        cancelLabel="Abbrechen"
        isDestructive
        isSaving={isSaving}
      />
    </div>
  );
}
