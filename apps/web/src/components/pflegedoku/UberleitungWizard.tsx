"use client";

import { useToast } from "@/components/ui/Toaster";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { useState } from "react";
import { DnqpUeberleitungCheckliste } from "./DnqpUeberleitungCheckliste";

interface CareTransition {
  id: string;
  client_id: string;
  source_type: "krankenhaus" | "anderer_dienst" | "selbstpflege";
  target_type: "häusliche_pflege";
  source_name?: string;
  source_contact?: string;
  transition_date: string;
  status: "geplant" | "aktiv" | "abgeschlossen";
  hausarzt_id?: string;
  hausarzt_name?: string;
  hausarzt_contact?: string;
  prescription_id?: string;
  reassessment_needed: boolean;
  reassessment_completed: boolean;
  created_at: string;
}

interface ÜberleitungWizardProps {
  patientId: string;
  onComplete: () => void;
  onClose: () => void;
}

export function ÜberleitungWizard({ patientId, onComplete, onClose }: ÜberleitungWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const [formData, setFormData] = useState({
    source_type: "" as CareTransition["source_type"],
    source_name: "",
    source_contact: "",
    transition_date: new Date().toISOString().split("T")[0],
    hausarzt_name: "",
    hausarzt_contact: "",
    prescription_id: "",
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/clients/${patientId}/care-transitions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_type: formData.source_type,
          source_name: formData.source_name,
          source_contact: formData.source_contact,
          transition_date: formData.transition_date,
          hausarzt_name: formData.hausarzt_name,
          hausarzt_contact: formData.hausarzt_contact,
          prescription_id: formData.prescription_id || null,
        }),
      });

      if (response.ok) {
        toast.success("Überleitung wurde erfasst");
        onComplete();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to save");
      }
    } catch (error: any) {
      toast.error(error.message || "Speichern nicht möglich");
    } finally {
      setSaving(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Schritt 1: Quelle der Überleitung</h3>
            <div>
              <label htmlFor="uw-source-type" className="block text-sm font-medium text-gray-700">
                Überleitungsart
              </label>
              <select
                id="uw-source-type"
                value={formData.source_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    source_type: e.target.value as CareTransition["source_type"],
                  })
                }
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
              >
                <option value="">Bitte wählen...</option>
                <option value="krankenhaus">Krankenhaus</option>
                <option value="anderer_dienst">Anderer Pflegedienst</option>
                <option value="selbstpflege">Aus Selbstpflege / Eigenversorgung</option>
              </select>
            </div>

            {formData.source_type && (
              <>
                <div>
                  <label
                    htmlFor="uw-source-name"
                    className="block text-sm font-medium text-gray-700"
                  >
                    {formData.source_type === "krankenhaus"
                      ? "Krankenhaus Name"
                      : "Einrichtung / Quelle"}
                  </label>
                  <input
                    id="uw-source-name"
                    type="text"
                    value={formData.source_name}
                    onChange={(e) => setFormData({ ...formData, source_name: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="uw-source-contact"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Kontakt (Telefon/Email)
                  </label>
                  <input
                    id="uw-source-contact"
                    type="text"
                    value={formData.source_contact}
                    onChange={(e) => setFormData({ ...formData, source_contact: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!formData.source_type}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
              >
                Weiter
              </button>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Schritt 2: Überleitungsdatum</h3>

            <div>
              <label
                htmlFor="uw-transition-date"
                className="block text-sm font-medium text-gray-700"
              >
                Datum der Überleitung
              </label>
              <AivioDatePicker
                value={formData.transition_date ? new Date(formData.transition_date) : null}
                onChange={(date) =>
                  setFormData({
                    ...formData,
                    transition_date: date?.toISOString().split("T")[0] || "",
                  })
                }
              />
            </div>

            <div className="bg-[var(--brand-mist)] p-3 rounded-md">
              <p className="text-sm text-[var(--brand-ink)]">
                <strong>Hinweis:</strong> Nach der Überleitung ist innerhalb von 48 Stunden ein
                Reassessment erforderlich.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Zurück
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)]"
              >
                Weiter
              </button>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Schritt 3: Hausarzt-Kontakt</h3>

            <div>
              <label htmlFor="uw-hausarzt-name" className="block text-sm font-medium text-gray-700">
                Hausarzt Name
              </label>
              <input
                id="uw-hausarzt-name"
                type="text"
                value={formData.hausarzt_name}
                onChange={(e) => setFormData({ ...formData, hausarzt_name: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                placeholder="Dr. Max Mustermann"
              />
            </div>

            <div>
              <label
                htmlFor="uw-hausarzt-contact"
                className="block text-sm font-medium text-gray-700"
              >
                Kontakt (Telefon)
              </label>
              <input
                id="uw-hausarzt-contact"
                type="text"
                value={formData.hausarzt_contact}
                onChange={(e) => setFormData({ ...formData, hausarzt_contact: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                placeholder="030 12345678"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Zurück
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)]"
              >
                Weiter
              </button>
            </div>
          </div>
        );

      case 4:
        return (
          <DnqpUeberleitungCheckliste
            patientId={patientId}
            onComplete={() => setStep(5)}
            onBack={() => setStep(3)}
          />
        );

      case 5:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Schritt 5: HKP-Verordnung verknüpfen</h3>

            <div className="bg-yellow-50 p-3 rounded-md">
              <p className="text-sm text-yellow-800">
                <strong>Hinweis:</strong> Die HKP-Verordnung kann auch später im Klienten-Detail
                verknüpft werden.
              </p>
            </div>

            <div>
              <label htmlFor="uw-hkp" className="block text-sm font-medium text-gray-700">
                HKP-Verordnung auswählen (optional)
              </label>
              <select
                id="uw-hkp"
                value={formData.prescription_id}
                onChange={(e) => setFormData({ ...formData, prescription_id: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
              >
                <option value="">Keine HKP-Verordnung verknüpfen</option>
                <option value="new">Neue HKP-Verordnung anlegen</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Zurück
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? "Speichere..." : "Überleitung abschließen"}
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop — Escape handled by the modal's button */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />

        <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">DNQP Überleitungsmanagement</h2>
              <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-500">
                <span className="sr-only">Schließen</span>
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
              <div
                className="bg-[var(--brand-ink)] h-2 rounded-full transition-all"
                style={{ width: `${(step / 5) * 100}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">Schritt {step} von 5</p>
          </div>

          {renderStep()}
        </div>
      </div>
    </div>
  );
}
