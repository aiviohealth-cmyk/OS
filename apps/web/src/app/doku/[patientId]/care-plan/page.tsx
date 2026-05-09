"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { OfflineIndicator } from "@/components/offline-indicator";
import { SignatureCapture } from "@/components/doku/signature-capture";
import { docClient } from "@/lib/api/documentation";

type Frequency =
  | "täglich"
  | "wöchentlich"
  | "bei Bedarf"
  | "2x täglich"
  | "3x täglich";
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

export default function CarePlanPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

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
  const [validFrom, setValidFrom] = useState(
    new Date().toISOString().slice(0, 10),
  );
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
    setMeasures((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [key]: value } : m)),
    );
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
      setError("Bitte mindestens eine Maßnahme eintragen.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const content = {
        measures: filled,
        validFrom,
        validUntil: validUntil || null,
        signature,
        signedAt: signature ? new Date().toISOString() : null,
      };

      const result = await docClient.createDocumentEntry(patientId, {
        docType: "CARE_PLAN",
        content,
        clientId: crypto.randomUUID(),
      });

      if (signature && result.data?.id) {
        await docClient.signDocumentEntry(result.data.id);
      }

      setSuccess(true);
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
          <h1 className="text-lg font-semibold text-gray-900">Maßnahmenplan</h1>
          <p className="text-xs text-gray-500">
            Pflegeplanung & Durchführungsnachweis
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "..." : "Speichern"}
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {success && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
            Maßnahmenplan gespeichert{signature ? " und signiert" : ""}
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Validity Period */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-gray-900 mb-3">
            Gültigkeitszeitraum
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="valid-from"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Gültig ab
              </label>
              <input
                id="valid-from"
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label
                htmlFor="valid-until"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Gültig bis (optional)
              </label>
              <input
                id="valid-until"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                min={validFrom}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Measures Table */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Maßnahmen</h2>
            <button
              type="button"
              onClick={addMeasure}
              className="text-sm text-blue-600 font-medium hover:underline"
            >
              + Hinzufügen
            </button>
          </div>

          <div className="space-y-4">
            {measures.map((measure, idx) => (
              <div
                key={measure.id}
                className="border border-gray-100 rounded-lg p-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Maßnahme {idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={measure.status}
                      onChange={(e) =>
                        updateMeasure(measure.id, "status", e.target.value)
                      }
                      className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${STATUS_COLORS[measure.status]}`}
                    >
                      <option value="aktiv">aktiv</option>
                      <option value="pausiert">pausiert</option>
                      <option value="abgeschlossen">abgeschlossen</option>
                    </select>
                    {measures.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMeasure(measure.id)}
                        className="text-gray-400 hover:text-red-500 text-sm p-1"
                        aria-label="Maßnahme entfernen"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  value={measure.description}
                  onChange={(e) =>
                    updateMeasure(measure.id, "description", e.target.value)
                  }
                  rows={2}
                  placeholder="Beschreibung der Maßnahme..."
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                />

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor={`freq-${measure.id}`}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      Frequenz
                    </label>
                    <select
                      id={`freq-${measure.id}`}
                      value={measure.frequency}
                      onChange={(e) =>
                        updateMeasure(measure.id, "frequency", e.target.value)
                      }
                      className="w-full p-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                      htmlFor={`qual-${measure.id}`}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      Qualifikation
                    </label>
                    <select
                      id={`qual-${measure.id}`}
                      value={measure.qualification}
                      onChange={(e) =>
                        updateMeasure(
                          measure.id,
                          "qualification",
                          e.target.value,
                        )
                      }
                      className="w-full p-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option>Pflegefachkraft</option>
                      <option>Pflegehilfskraft</option>
                      <option>Arzt</option>
                      <option>Therapeut</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`lk-${measure.id}`}
                      className="block text-xs text-gray-500 mb-1"
                    >
                      LK-Referenz
                    </label>
                    <input
                      id={`lk-${measure.id}`}
                      type="text"
                      value={measure.lkReference}
                      onChange={(e) =>
                        updateMeasure(measure.id, "lkReference", e.target.value)
                      }
                      placeholder="z.B. LK 1a"
                      className="w-full p-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Signature */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-gray-900 mb-3">
            Durchführungsnachweis
          </h2>
          {signature ? (
            <div>
              <div className="border border-gray-200 rounded-lg overflow-hidden mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={signature}
                  alt="Unterschrift"
                  className="w-full h-24 object-contain bg-white"
                />
              </div>
              <div className="flex gap-2">
                <p className="text-xs text-green-600 flex-1">
                  Signiert am {new Date().toLocaleString("de-DE")}
                </p>
                <button
                  type="button"
                  onClick={() => setSignature(null)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Zurücksetzen
                </button>
              </div>
            </div>
          ) : showSignature ? (
            <SignatureCapture
              onSave={handleSignatureSave}
              onCancel={() => setShowSignature(false)}
              label="Unterschrift Pflegeperson"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowSignature(true)}
              className="w-full py-8 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors text-sm font-medium"
            >
              ✍ Unterschrift hinzufügen
            </button>
          )}
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
}
