"use client";

import { SignatureCapture } from "@/components/doku/signature-capture";
import { OfflineIndicator } from "@/components/offline-indicator";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { docClient } from "@/lib/api/documentation";
import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";

type Frequency = "täglich" | "wöchentlich" | "bei Bedarf" | "2x täglich" | "3x täglich";
type MeasureStatus = "aktiv" | "abgeschlossen" | "pausiert";

interface Measure {
  id: string;
  description: string;
  frequency: Frequency;
  qualification: string;
  lkReference: string;
  status: MeasureStatus;
}

const FREQUENCY_OPTIONS: Frequency[] = [
  "täglich",
  "2x täglich",
  "3x täglich",
  "wöchentlich",
  "bei Bedarf",
];

const STATUS_COLORS: Record<MeasureStatus, string> = {
  aktiv: "bg-green-100 text-green-700",
  abgeschlossen: "bg-gray-100 text-gray-600",
  pausiert: "bg-yellow-100 text-yellow-700",
};

interface MassnahmenTabProps {
  patientId: string;
}

export function MassnahmenTab({ patientId }: MassnahmenTabProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [measures, setMeasures] = useState<Measure[]>([
    {
      id: crypto.randomUUID(),
      description: "",
      frequency: "täglich",
      qualification: "Pflegefachkraft",
      lkReference: "",
      status: "aktiv",
    },
  ]);
  const [validFrom, setValidFrom] = useState(new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState("");
  const [showSignature, setShowSignature] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const addMeasure = () => {
    setMeasures((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        description: "",
        frequency: "täglich",
        qualification: "Pflegefachkraft",
        lkReference: "",
        status: "aktiv",
      },
    ]);
  };

  const updateMeasure = (id: string, key: keyof Measure, value: string) => {
    setMeasures((prev) => prev.map((m) => (m.id === id ? { ...m, [key]: value } : m)));
  };

  const removeMeasure = (id: string) => {
    setMeasures((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSignatureSave = (dataUrl: string) => {
    setSignature(dataUrl);
    setShowSignature(false);
  };

  const handleSave = async () => {
    const filled = measures.filter((m) => m.description.trim());
    if (filled.length === 0) {
      setError("Bitte mindestens eine Maßnahme beschreiben");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await docClient.createDocumentEntry(patientId, {
        docType: "CARE_PLAN",
        content: {
          measures: filled.map(({ id, ...m }) => m),
          validFrom,
          validUntil: validUntil || null,
          signature: signature || null,
          assessmentDate: new Date().toISOString(),
        },
        clientId: crypto.randomUUID(),
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <OfflineIndicator isOnline={isOnline} />

      {success && (
        <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
          Maßnahmenplan gespeichert
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Validity Period */}
      <div className="bg-white dark:bg-[var(--surface-base)] rounded-xl border border-gray-200 dark:border-[var(--gray-600)] p-4">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Gültigkeitszeitraum</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="mt-valid-from"
              className="block text-xs text-gray-500 dark:text-gray-400 mb-1"
            >
              Von
            </label>
            <AivioDatePicker
              value={validFrom ? new Date(validFrom) : null}
              onChange={(date) => setValidFrom(date?.toISOString().split("T")[0] || "")}
            />
          </div>
          <div>
            <label
              htmlFor="mt-valid-until"
              className="block text-xs text-gray-500 dark:text-gray-400 mb-1"
            >
              Bis (optional)
            </label>
            <AivioDatePicker
              value={validUntil ? new Date(validUntil) : null}
              onChange={(date) => setValidUntil(date?.toISOString().split("T")[0] || "")}
            />
          </div>
        </div>
      </div>

      {/* Measures */}
      <div className="bg-white dark:bg-[var(--surface-base)] rounded-xl border border-gray-200 dark:border-[var(--gray-600)] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900">Maßnahmen</h3>
          <button
            type="button"
            onClick={addMeasure}
            className="flex items-center gap-1 px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold rounded-lg hover:bg-[var(--brand-slate)]"
          >
            + Maßnahme
          </button>
        </div>

        {measures.length === 0 ? (
          <EmptyState
            emptyStateType="first-use"
            icon={ClipboardList}
            title="Noch keine Maßnahmen geplant"
            description="Füge deine erste Maßnahme hinzu um den Pflegeplan zu starten."
            action={{
              label: "+ Maßnahme",
              onClick: addMeasure,
            }}
          />
        ) : (
          measures.map((measure, idx) => (
            <div key={measure.id} className="border border-gray-200 rounded-lg p-3 mb-3 last:mb-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-500">Maßnahme {idx + 1}</span>
                {measures.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMeasure(measure.id)}
                    className="text-red-600 hover:text-red-800 text-xs"
                  >
                    Entfernen
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor={`${measure.id}-desc`}
                    className="block text-xs text-gray-500 mb-1"
                  >
                    Beschreibung
                  </label>
                  <textarea
                    id={`${measure.id}-desc`}
                    value={measure.description}
                    onChange={(e) => updateMeasure(measure.id, "description", e.target.value)}
                    rows={2}
                    placeholder="Was wird benötigt?"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor={`${measure.id}-freq`}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      Frequenz
                    </label>
                    <select
                      id={`${measure.id}-freq`}
                      value={measure.frequency}
                      onChange={(e) =>
                        updateMeasure(measure.id, "frequency", e.target.value as Frequency)
                      }
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-[var(--brand-ink)]"
                    >
                      {FREQUENCY_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`${measure.id}-qual`}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      Qualifikation
                    </label>
                    <select
                      id={`${measure.id}-qual`}
                      value={measure.qualification}
                      onChange={(e) => updateMeasure(measure.id, "qualification", e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-[var(--brand-ink)]"
                    >
                      <option value="Pflegefachkraft">Pflegefachkraft</option>
                      <option value="Pflegehilfskraft">Pflegehilfskraft</option>
                      <option value="Behandlungspflege">Behandlungspflege</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor={`${measure.id}-lk`} className="block text-xs text-gray-500 mb-1">
                    LK-Referenz (optional)
                  </label>
                  <input
                    id={`${measure.id}-lk`}
                    type="text"
                    value={measure.lkReference}
                    onChange={(e) => updateMeasure(measure.id, "lkReference", e.target.value)}
                    placeholder="z.B. §37.3 SGB XI"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  />
                </div>

                <div>
                  {/* biome-ignore lint/a11y/noLabelWithoutControl: status is a group of toggle buttons, not a single form control */}
                  <label className="block text-xs text-gray-500 mb-1">Status</label>
                  <div className="flex gap-2">
                    {(["aktiv", "pausiert", "abgeschlossen"] as MeasureStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => updateMeasure(measure.id, "status", status)}
                        className={[
                          "flex-1 py-1.5 px-2 rounded text-xs font-medium border transition-colors",
                          measure.status === status
                            ? `${STATUS_COLORS[status]} border-current`
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100",
                        ].join(" ")}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Signature */}
      {signature ? (
        <div className="bg-white dark:bg-[var(--surface-base)] rounded-xl border border-gray-200 dark:border-[var(--gray-600)] p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Unterschrift vorhanden
            </span>
            <button
              type="button"
              onClick={() => setSignature(null)}
              className="text-red-600 hover:text-red-800 text-xs"
            >
              Entfernen
            </button>
          </div>
          <img
            src={signature}
            alt="Unterschrift"
            className="h-20 border border-gray-200 dark:border-[var(--gray-600)] rounded-lg p-2"
          />
        </div>
      ) : (
        <div className="bg-white dark:bg-[var(--surface-base)] rounded-xl border border-gray-200 dark:border-[var(--gray-600)] p-4">
          <button
            type="button"
            onClick={() => setShowSignature(true)}
            className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-[var(--gray-600)] rounded-lg text-gray-500 dark:text-gray-400 text-sm hover:border-gray-400 hover:text-[var(--brand-ink)] transition-colors"
          >
            + Unterschrift
          </button>
        </div>
      )}

      {showSignature && (
        <SignatureCapture onSave={handleSignatureSave} onCancel={() => setShowSignature(false)} />
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] disabled:opacity-50"
        >
          {saving ? "Speichern..." : "Speichern"}
        </button>
      </div>
    </div>
  );
}
