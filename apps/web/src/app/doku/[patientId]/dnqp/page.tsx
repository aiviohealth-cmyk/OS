"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { OfflineIndicator } from "@/components/offline-indicator";
import { docClient } from "@/lib/api/documentation";
import { PflegeschulungView } from "@/components/organisms/schulung";

const SKIN_CONDITIONS = ["ok", "abnormal"] as const;

const RISK_FACTORS = [
  "Bewegungseinschränkung",
  "Inkontinenz",
  "Fehlernährung",
  "Dehydrierung",
  "Medikamente",
  "Hochalter",
  "Fieber",
  "Rauchen",
] as const;

interface DnqpEntry {
  id: string;
  assessmentDate: string;
  skinCondition: string;
  riskFactors: string[];
  remarks?: string;
  photoPreview?: string;
  createdAt: string;
}

export default function DnqpPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

  const [isOnline, setIsOnline] = useState(true);
  const [entries, setEntries] = useState<DnqpEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    assessmentDate: new Date().toISOString().slice(0, 10),
    skinCondition: "ok" as string,
    riskFactors: [] as string[],
    remarks: "",
    photoPreview: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleRiskFactorToggle = (factor: string) => {
    setForm((prev) => ({
      ...prev,
      riskFactors: prev.riskFactors.includes(factor)
        ? prev.riskFactors.filter((f) => f !== factor)
        : [...prev.riskFactors, factor],
    }));
  };

  const handleSave = async () => {
    if (!form.skinCondition) {
      setError("Bitte wählen Sie den Hautzustand aus.");
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const content = {
        skinCondition: form.skinCondition,
        riskFactors: form.riskFactors,
        remarks: form.remarks || undefined,
        assessmentDate: form.assessmentDate,
      };

      await docClient.createDocumentEntry(patientId, {
        docType: "DNQP",
        content,
        clientId: crypto.randomUUID(),
      });

      const newEntry: DnqpEntry = {
        id: crypto.randomUUID(),
        ...content,
        photoPreview: form.photoPreview || undefined,
        createdAt: new Date().toISOString(),
      };

      setEntries((prev) => [newEntry, ...prev]);
      setSuccess(true);
      setShowForm(false);
      setForm({
        assessmentDate: new Date().toISOString().slice(0, 10),
        skinCondition: SKIN_CONDITIONS[0] as string,
        riskFactors: [],
        remarks: "",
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
          <h1 className="text-lg font-semibold text-gray-900">DNQP Hautintegrität</h1>
          <p className="text-xs text-gray-500">Assessment, Foto-Upload & Protokoll</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)]"
        >
          + Assessment
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {success && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
            Assessment gespeichert
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Assessment Form */}
        {showForm && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-4">
            <h2 className="font-semibold text-gray-900">Neues Assessment</h2>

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
                onChange={(e) => setForm({ ...form, assessmentDate: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--color-info)] focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="skin-condition"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Hautzustand
              </label>
              <select
                id="skin-condition"
                value={form.skinCondition}
                onChange={(e) => setForm({ ...form, skinCondition: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--color-info)] focus:border-transparent"
              >
                <option value="ok">ok</option>
                <option value="abnormal">abnormal</option>
              </select>
            </div>

            <div>
              <p className="block text-xs font-medium text-gray-700 mb-2">Risikofaktoren</p>
              <div className="grid grid-cols-2 gap-2">
                {RISK_FACTORS.map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => handleRiskFactorToggle(factor)}
                    className={`p-3 text-xs rounded-lg border transition-colors ${
                      form.riskFactors.includes(factor)
                        ? "bg-gray-100 border-gray-300 text-[var(--brand-slate)]"
                        : "bg-gray-50 border-gray-300 text-gray-700"
                    }`}
                  >
                    {factor}
                  </button>
                ))}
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
                    alt="Hautfoto"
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
                        fileInputRef.current.setAttribute("capture", "environment");
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-[var(--brand-ink)] transition-colors"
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
                    className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-[var(--brand-ink)] transition-colors"
                  >
                    <span className="text-2xl">🖼️</span>
                    <span className="text-xs font-medium">Galerie</span>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="remarks" className="block text-xs font-medium text-gray-700 mb-1">
                Bemerkungen
              </label>
              <textarea
                id="remarks"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                rows={2}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--color-info)] focus:border-transparent"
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
                className="flex-1 py-3 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] disabled:opacity-50"
              >
                {saving ? "Speichern..." : "Speichern"}
              </button>
            </div>
          </div>
        )}

        {/* Assessment History */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">Assessment-Verlauf</h2>
          {entries.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
              <p className="text-4xl mb-3">🩺</p>
              <p>Noch keine DNQP-Hautintegritäts-Assessments vorhanden.</p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-3 text-[var(--brand-ink)] text-sm font-medium hover:underline"
              >
                Erstes Assessment erfassen
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div key={entry.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {entry.skinCondition === "ok" ? "ok" : "abnormal"}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {new Date(entry.assessmentDate).toLocaleDateString("de-DE")}
                      </p>
                    </div>
                    <div className="text-right">
                      {entry.riskFactors.length > 0 && (
                        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
                          {entry.riskFactors.length} Risikofaktoren
                        </span>
                      )}
                    </div>
                  </div>

                  {entry.photoPreview && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={entry.photoPreview}
                      alt="Hautfoto"
                      className="w-full h-32 object-cover rounded-lg mb-3 border border-gray-100"
                    />
                  )}

                  {entry.riskFactors.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {entry.riskFactors.map((factor) => (
                        <span
                          key={factor}
                          className="text-xs bg-gray-100 text-[var(--brand-slate)] px-2 py-0.5 rounded-full"
                        >
                          {factor}
                        </span>
                      ))}
                    </div>
                  )}

                  {entry.remarks && (
                    <p className="text-xs text-gray-500 mt-1 border-t border-gray-100 pt-2">
                      {entry.remarks}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pflegeschulung-Dokumentation */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <PflegeschulungView patientId={patientId} />
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
}
