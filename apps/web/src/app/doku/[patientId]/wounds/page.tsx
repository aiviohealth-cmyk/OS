// @ts-nocheck
"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { OfflineIndicator } from "@/components/offline-indicator";
import { docClient } from "@/lib/api/documentation";

const WOUND_LOCATIONS = [
  "Sakral / Steiß",
  "Ferse links",
  "Ferse rechts",
  "Knöchel links",
  "Knöchel rechts",
  "Unterschenkel links",
  "Unterschenkel rechts",
  "Oberschenkel links",
  "Oberschenkel rechts",
  "Gesäß links",
  "Gesäß rechts",
  "Trochanter links",
  "Trochanter rechts",
  "Ellenbogen links",
  "Ellenbogen rechts",
  "Schulter links",
  "Schulter rechts",
  "Ohr links",
  "Ohr rechts",
  "Bauch",
  "Rücken",
  "Sonstiges",
] as const;

const WOUND_TYPES = [
  "Dekubitus",
  "Ulcus cruris venosum",
  "Ulcus cruris arteriosum",
  "Diabetisches Fußsyndrom",
  "Operationswunde",
  "Traumatische Wunde",
  "Fistel",
  "Tumor-Wunde",
  "Sonstiges",
] as const;

const WOUND_STAGES = [
  "Grad I — Nicht wegdrückbare Rötung",
  "Grad II — Oberflächliche Wunde",
  "Grad III — Tiefe Wunde",
  "Grad IV — Knochen/Sehne betroffen",
] as const;

const EXUDATE_TYPES = ["Serös", "Blutig", "Eitrig", "Gemischt"] as const;
const EXUDATE_AMOUNTS = ["Keine", "Gering", "Mäßig", "Stark"] as const;

interface WoundEntry {
  id: string;
  woundLocation: string;
  woundType: string;
  assessmentDate: string;
  lengthMm?: number;
  widthMm?: number;
  depthMm?: number;
  woundStage?: string;
  exudateType?: string;
  exudateAmount?: string;
  surroundingTissue?: string;
  dressingType?: string;
  treatmentUsed?: string;
  notes?: string;
  photoPreview?: string;
  createdAt: string;
}

export default function WoundsPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isOnline, setIsOnline] = useState(true);
  const [wounds, setWounds] = useState<WoundEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    woundLocation: WOUND_LOCATIONS[0] as string,
    woundType: WOUND_TYPES[0] as string,
    assessmentDate: new Date().toISOString().slice(0, 10),
    lengthMm: "",
    widthMm: "",
    depthMm: "",
    woundStage: "",
    exudateType: "",
    exudateAmount: "",
    surroundingTissue: "",
    dressingType: "",
    treatmentUsed: "",
    notes: "",
    photoPreview: "",
  });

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

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm((f) => ({ ...f, photoPreview: ev.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.woundLocation || !form.woundType) {
      setError("Bitte Wundlokalisation und Wundtyp angeben.");
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const content = {
        woundLocation: form.woundLocation,
        woundType: form.woundType,
        assessmentDate: form.assessmentDate,
        lengthMm: form.lengthMm ? Number(form.lengthMm) : undefined,
        widthMm: form.widthMm ? Number(form.widthMm) : undefined,
        depthMm: form.depthMm ? Number(form.depthMm) : undefined,
        woundStage: form.woundStage || undefined,
        exudateType: form.exudateType || undefined,
        exudateAmount: form.exudateAmount || undefined,
        surroundingTissue: form.surroundingTissue || undefined,
        dressingType: form.dressingType || undefined,
        treatmentUsed: form.treatmentUsed || undefined,
        notes: form.notes || undefined,
      };

      await docClient.createDocumentEntry(patientId, {
        docType: "WOUND",
        content,
        clientId: crypto.randomUUID(),
      });

      const newEntry: WoundEntry = {
        id: crypto.randomUUID(),
        ...content,
        photoPreview: form.photoPreview || undefined,
        createdAt: new Date().toISOString(),
      };

      setWounds((prev) => [newEntry, ...prev]);
      setSuccess(true);
      setShowForm(false);
      setForm({
        woundLocation: WOUND_LOCATIONS[0] as string,
        woundType: WOUND_TYPES[0] as string,
        assessmentDate: new Date().toISOString().slice(0, 10),
        lengthMm: "",
        widthMm: "",
        depthMm: "",
        woundStage: "",
        exudateType: "",
        exudateAmount: "",
        surroundingTissue: "",
        dressingType: "",
        treatmentUsed: "",
        notes: "",
        photoPreview: "",
      });
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <OfflineIndicator isOnline={isOnline} />

      <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-gray-600 hover:text-gray-900 p-1"
        >
          &#8592;
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-gray-900">
            Wunddokumentation
          </h1>
          <p className="text-xs text-gray-500">
            Wundkarte, Verlauf & Verbandwechsel
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
        >
          + Neue Wunde
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {success && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
            Wunddokumentation gespeichert
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Wound Intake Form */}
        {showForm && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-4">
            <h2 className="font-semibold text-gray-900">Neue Wunderfassung</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="wound-location"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Wundlokalisation
                </label>
                <select
                  id="wound-location"
                  value={form.woundLocation}
                  onChange={(e) =>
                    setForm({ ...form, woundLocation: e.target.value })
                  }
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {WOUND_LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="wound-type"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Wundtyp
                </label>
                <select
                  id="wound-type"
                  value={form.woundType}
                  onChange={(e) =>
                    setForm({ ...form, woundType: e.target.value })
                  }
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {WOUND_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="assessment-date"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Datum der Erfassung
              </label>
              <input
                id="assessment-date"
                type="date"
                value={form.assessmentDate}
                onChange={(e) =>
                  setForm({ ...form, assessmentDate: e.target.value })
                }
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <p className="block text-xs font-medium text-gray-700 mb-2">
                Wundgröße
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["lengthMm", "widthMm", "depthMm"] as const).map((dim, i) => (
                  <div key={dim}>
                    <label
                      htmlFor={dim}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      {["Länge", "Breite", "Tiefe"][i]} (mm)
                    </label>
                    <input
                      id={dim}
                      type="number"
                      value={form[dim]}
                      onChange={(e) =>
                        setForm({ ...form, [dim]: e.target.value })
                      }
                      placeholder="—"
                      className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      inputMode="numeric"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="wound-stage"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Wundstadium
                </label>
                <select
                  id="wound-stage"
                  value={form.woundStage}
                  onChange={(e) =>
                    setForm({ ...form, woundStage: e.target.value })
                  }
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">— auswählen —</option>
                  {WOUND_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="block text-xs font-medium text-gray-700 mb-1">
                  Exsudat
                </p>
                <div className="flex gap-1">
                  <select
                    value={form.exudateType}
                    onChange={(e) =>
                      setForm({ ...form, exudateType: e.target.value })
                    }
                    className="flex-1 p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Typ</option>
                    {EXUDATE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.exudateAmount}
                    onChange={(e) =>
                      setForm({ ...form, exudateAmount: e.target.value })
                    }
                    className="flex-1 p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Menge</option>
                    {EXUDATE_AMOUNTS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="surrounding-tissue"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Wundumgebung
              </label>
              <input
                id="surrounding-tissue"
                type="text"
                value={form.surroundingTissue}
                onChange={(e) =>
                  setForm({ ...form, surroundingTissue: e.target.value })
                }
                placeholder="Rötung, Mazeration, Ödem, Kallosität..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="dressing-type"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Verbandtyp
                </label>
                <input
                  id="dressing-type"
                  type="text"
                  value={form.dressingType}
                  onChange={(e) =>
                    setForm({ ...form, dressingType: e.target.value })
                  }
                  placeholder="Hydrokolloid, Alginat..."
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label
                  htmlFor="treatment-used"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Behandlung
                </label>
                <input
                  id="treatment-used"
                  type="text"
                  value={form.treatmentUsed}
                  onChange={(e) =>
                    setForm({ ...form, treatmentUsed: e.target.value })
                  }
                  placeholder="Antiseptikum, Salbe..."
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Photo Upload */}
            <div>
              <label
                htmlFor="photo-upload"
                className="block text-xs font-medium text-gray-700 mb-2"
              >
                Foto (optional)
              </label>
              <input
                id="photo-upload"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoCapture}
                className="hidden"
              />
              {form.photoPreview ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.photoPreview}
                    alt="Wundfoto"
                    className="w-full h-40 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, photoPreview: "" })}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm font-bold hover:bg-red-600"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.setAttribute(
                          "capture",
                          "environment",
                        );
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors"
                  >
                    <span className="text-2xl">📷</span>
                    <span className="text-xs font-medium">Kamera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.removeAttribute("capture");
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors"
                  >
                    <span className="text-2xl">🖼️</span>
                    <span className="text-xs font-medium">Galerie</span>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="wound-notes"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Notizen
              </label>
              <textarea
                id="wound-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Speichern..." : "Speichern"}
              </button>
            </div>
          </div>
        )}

        {/* Wound History */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">Wundverlauf</h2>
          {wounds.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
              <p className="text-4xl mb-3">🩹</p>
              <p>Noch keine Wunddokumentation vorhanden.</p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-3 text-blue-600 text-sm font-medium hover:underline"
              >
                Erste Wunde erfassen
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {wounds.map((wound) => (
                <div
                  key={wound.id}
                  className="bg-white rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {wound.woundLocation}
                      </h3>
                      <p className="text-xs text-gray-500">{wound.woundType}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-gray-700">
                        {new Date(wound.assessmentDate).toLocaleDateString(
                          "de-DE",
                        )}
                      </p>
                      {wound.woundStage && (
                        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
                          {wound.woundStage.split("—")[0]?.trim() ?? ""}
                        </span>
                      )}
                    </div>
                  </div>

                  {wound.photoPreview && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={wound.photoPreview}
                      alt="Wundfoto"
                      className="w-full h-32 object-cover rounded-lg mb-3 border border-gray-100"
                    />
                  )}

                  <div className="grid grid-cols-3 gap-2 text-center">
                    {wound.lengthMm && (
                      <Metric label="Länge" value={`${wound.lengthMm}mm`} />
                    )}
                    {wound.widthMm && (
                      <Metric label="Breite" value={`${wound.widthMm}mm`} />
                    )}
                    {wound.depthMm && (
                      <Metric label="Tiefe" value={`${wound.depthMm}mm`} />
                    )}
                    {wound.exudateType && (
                      <Metric label="Exsudat" value={wound.exudateType} />
                    )}
                    {wound.exudateAmount && (
                      <Metric label="Menge" value={wound.exudateAmount} />
                    )}
                  </div>

                  {wound.dressingType && (
                    <p className="text-xs text-gray-500 mt-2">
                      <span className="font-medium">Verband:</span>{" "}
                      {wound.dressingType}
                      {wound.treatmentUsed && ` / ${wound.treatmentUsed}`}
                    </p>
                  )}
                  {wound.notes && (
                    <p className="text-xs text-gray-500 mt-1 border-t border-gray-100 pt-2">
                      {wound.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-2">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}
