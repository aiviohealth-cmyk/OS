"use client";

import { useToast } from "@/components/ui/Toaster";
import { ClipboardList } from "lucide-react";
import { useState } from "react";

interface PflegeberichteTabProps {
  patientId: string;
}

interface CareReport {
  id: string;
  content: unknown;
  createdAt: string;
}

interface SkinInspection {
  date: string;
  status: "intakt" | "gerötet" | "verletzt" | "decubitus";
  location?: string;
  stage?: "1" | "2" | "3" | "4";
  notes?: string;
}

export function PflegeberichteTab({ patientId }: PflegeberichteTabProps) {
  const [entry, setEntry] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading] = useState(false);
  const [chronology] = useState<CareReport[]>([]);
  const toast = useToast();

  // Skin integrity fields
  const [skinInspection, setSkinInspection] = useState<SkinInspection>({
    date: new Date().toISOString().split("T")[0]!,
    status: "intakt",
    location: "",
    stage: undefined,
    notes: "",
  });
  const [hasConsent, setHasConsent] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);

  const handleSave = async () => {
    if (!entry.trim()) return;
    setSaving(true);

    try {
      const response = await fetch(`/api/v1/clients/${patientId}/care-reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entry,
          skin_inspection: skinInspection,
        }),
      });

      if (response.ok) {
        toast.success("Bericht und Hautinspektion wurden gespeichert");
        setSuccess(true);
        setEntry("");
        setTimeout(() => setSuccess(false), 3000);
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      toast.error("Speichern nicht möglich");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setPhotos([...photos, ...Array.from(e.target.files)]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hautinspektion - Pflichtfeld */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Hautinspektion (Pflicht)</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="skin-date" className="block text-sm font-medium text-gray-700">
              Datum
            </label>
            <input
              id="skin-date"
              type="date"
              value={skinInspection.date}
              onChange={(e) => setSkinInspection({ ...skinInspection, date: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="skin-status" className="block text-sm font-medium text-gray-700">
              Status
            </label>
            <select
              id="skin-status"
              value={skinInspection.status}
              onChange={(e) =>
                setSkinInspection({
                  ...skinInspection,
                  status: e.target.value as SkinInspection["status"],
                })
              }
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
            >
              <option value="intakt">Intakt</option>
              <option value="gerötet">Gerötet</option>
              <option value="verletzt">Verletzt</option>
              <option value="decubitus">Decubitus</option>
            </select>
          </div>

          {(skinInspection.status === "gerötet" ||
            skinInspection.status === "verletzt" ||
            skinInspection.status === "decubitus") && (
            <>
              <div>
                <label htmlFor="skin-location" className="block text-sm font-medium text-gray-700">
                  Lokalisation
                </label>
                <input
                  id="skin-location"
                  type="text"
                  value={skinInspection.location}
                  onChange={(e) =>
                    setSkinInspection({ ...skinInspection, location: e.target.value })
                  }
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  placeholder="z.B. Kreuzbein, Ferse..."
                />
              </div>

              {skinInspection.status === "decubitus" && (
                <div>
                  <label htmlFor="skin-stage" className="block text-sm font-medium text-gray-700">
                    Stage (nach EPUAP)
                  </label>
                  <select
                    id="skin-stage"
                    value={skinInspection.stage || ""}
                    onChange={(e) =>
                      setSkinInspection({
                        ...skinInspection,
                        stage: e.target.value as SkinInspection["stage"],
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  >
                    <option value="">Bitte wählen...</option>
                    <option value="1">Grad 1: Nicht wegdrückbare Rötung</option>
                    <option value="2">Grad 2: Teilwund</option>
                    <option value="3">Grad 3: Vollwund</option>
                    <option value="4">Grad 4: Ausgedehnter Gewebeverlust</option>
                  </select>
                </div>
              )}
            </>
          )}
        </div>

        <div className="mt-4">
          <label htmlFor="foto-dokumentation" className="block text-sm font-medium text-gray-700">
            Foto-Dokumentation
          </label>
          <input
            id="foto-dokumentation"
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoUpload}
            className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[var(--brand-mist)] file:text-[var(--brand-ink)] hover:file:bg-gray-100"
          />

          <div className="mt-2 flex items-center gap-2">
            <input
              type="checkbox"
              id="consent"
              checked={hasConsent}
              onChange={(e) => setHasConsent(e.target.checked)}
              className="h-4 w-4 text-[var(--brand-ink)] focus:ring-[var(--brand-ink)] border-gray-300 rounded"
            />
            <label htmlFor="consent" className="text-sm text-gray-700">
              Einwilligung des Patienten/der Patientin zur Foto-Dokumentation liegt vor
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="skin-notes" className="block text-sm font-medium text-gray-700">
            Notizen
          </label>
          <textarea
            id="skin-notes"
            value={skinInspection.notes}
            onChange={(e) => setSkinInspection({ ...skinInspection, notes: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
            rows={2}
            placeholder="Beschreibung des Befunds..."
          />
        </div>
      </div>

      {/* Pflegebericht */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Neuer Bericht</h3>
        <textarea
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          rows={4}
          placeholder="Bericht eingeben..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
          disabled={saving}
        />
        <div className="flex justify-end gap-2 mt-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !entry.trim()}
            className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] disabled:opacity-50"
          >
            {saving ? "Speichern..." : "Speichern"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Chronologie</h3>
        {loading ? (
          <p className="text-sm text-gray-500">Lade Chronologie...</p>
        ) : chronology.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-gray-200 p-8 text-center bg-[var(--surface-warm-2)]">
            <ClipboardList
              className="w-20 h-20 md:w-32 md:h-32 text-[var(--brand-ink)]"
              style={{ minWidth: "80px", minHeight: "80px" }}
            />
            <div>
              <p className="text-base font-semibold text-[var(--brand-ink)]">
                Hier entstehen deine ersten Pflegeberichte
              </p>
              <p className="mt-1 text-[13px] text-[var(--gray-700)] max-w-[200px]">
                Erstelle deinen ersten Bericht um die Chronologie zu starten.
              </p>
            </div>
            <button
              type="button"
              onClick={() => document.getElementById("pflegebericht-textarea")?.focus()}
              className="mt-4 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 text-sm"
            >
              Pflegebericht erstellen
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {chronology.map((item) => (
              <li key={item.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-900 whitespace-pre-wrap">
                  {((item.content as Record<string, unknown>)?.text as string) ??
                    JSON.stringify(item.content)}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(item.createdAt).toLocaleString("de-DE")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
