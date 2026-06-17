"use client";

import { OfflineIndicator } from "@/components/offline-indicator";
import { VoiceRecorder } from "@/components/organisms/VoiceRecorder";
import { AIStreamingResponse } from "@/components/ai/AIStreamingResponse";
import { docClient } from "@/lib/api/documentation";
import { useEffect, useState } from "react";

const SIS_FIELDS = [
  {
    id: "field1",
    label: "1. Kognition und Kommunikation",
    description:
      "Orientierung, Gedächtnis, Alltagsverständnis, Entscheidungsfähigkeit, Kommunikation",
  },
  {
    id: "field2",
    label: "2. Mobilität und Beweglichkeit",
    description: "Positionswechsel, Transfer, Fortbewegung, Treppensteigen",
  },
  {
    id: "field3",
    label: "3. Krankheitsbezogene Anforderungen",
    description: "Medikamentengabe, Wundversorgung, Inhalation, Blutzuckermessung",
  },
  {
    id: "field4",
    label: "4. Selbstständigkeit Selbstversorgung",
    description: "Körperpflege, Essen/Trinken, Ausscheidung, Kleiden",
  },
  {
    id: "field5",
    label: "5. Gestaltung des Alltagslebens",
    description: "Tagesstruktur, Freizeit, Hobbys, Haushalt",
  },
  {
    id: "field6",
    label: "6. Außerhäusliche Aktivitäten / Soziale Kontakte",
    description: "Ausflüge, Besuche, gesellschaftliche Teilhabe, Familie",
  },
] as const;

type RiskLevel = "niedrig" | "mittel" | "hoch";

interface FieldData {
  assessment: string;
  risk: RiskLevel;
  measures: string;
}

type MeasuresDerived = Array<{
  field: string;
  risk: RiskLevel;
  measures: string;
}>;

const RISK_COLORS: Record<RiskLevel, string> = {
  niedrig: "bg-success-100 text-success-800 border-success-300",
  mittel: "bg-warning-100 text-warning-800 border-warning-300",
  hoch: "bg-danger-100 text-danger-800 border-danger-300",
};

const RISK_BADGE: Record<RiskLevel, string> = {
  niedrig: "bg-success-100 text-success-700",
  mittel: "bg-warning-100 text-warning-700",
  hoch: "bg-danger-100 text-danger-700",
};

interface SisActiveProps {
  patientId: string;
}

export function SisActive({ patientId }: SisActiveProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [mainProblem, setMainProblem] = useState("");
  const [showMeasures, setShowMeasures] = useState(false);
  const [showAiSuggestion, setShowAiSuggestion] = useState(false);

  const [formData, setFormData] = useState<Record<string, FieldData>>(
    Object.fromEntries(
      SIS_FIELDS.map((f) => [f.id, { assessment: "", risk: "niedrig" as RiskLevel, measures: "" }])
    )
  );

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

  const updateField = (fieldId: string, key: keyof FieldData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [fieldId]: { ...prev[fieldId]!, [key]: value } as FieldData,
    }));
  };

  const derivedMeasures: MeasuresDerived = SIS_FIELDS.filter(
    (f) => formData[f.id]!.risk !== "niedrig" || formData[f.id]!.measures.trim()
  ).map((f) => ({
    field: f.label,
    risk: formData[f.id]!.risk,
    measures: formData[f.id]!.measures,
  }));

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      const content = {
        sisData: formData,
        mainProblem,
        assessmentDate: new Date().toISOString(),
        derivedMeasures,
      };

      await docClient.createDocumentEntry(patientId, {
        docType: "SIS",
        content,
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

  const riskCounts = SIS_FIELDS.reduce(
    (acc, f) => {
      acc[formData[f.id]!.risk]++;
      return acc;
    },
    { niedrig: 0, mittel: 0, hoch: 0 } as Record<RiskLevel, number>
  );

  return (
    <div className="space-y-4">
      <OfflineIndicator isOnline={isOnline} />

      {success && (
        <div className="p-3 bg-success-100 border border-success-400 text-success-800 rounded-lg text-sm">
          SIS-Assessment gespeichert
        </div>
      )}
      {error && (
        <div className="p-3 bg-danger-100 border border-danger-400 text-danger-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Risk Matrix Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h2 className="font-semibold text-gray-900 mb-3">Risikomatrix</h2>
        <div className="grid grid-cols-3 gap-3">
          {(["niedrig", "mittel", "hoch"] as RiskLevel[]).map((level) => (
            <div key={level} className={`rounded-lg border p-3 text-center ${RISK_COLORS[level]}`}>
              <p className="text-2xl font-bold">{riskCounts[level]}</p>
              <p className="text-sm font-medium capitalize">{level}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Problem */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <label htmlFor="main-problem" className="block text-sm font-medium text-gray-700 mb-2">
          Hauptproblem / Pflegeschwerpunkt
        </label>
        <textarea
          id="main-problem"
          value={mainProblem}
          onChange={(e) => setMainProblem(e.target.value)}
          rows={2}
          placeholder="Was ist das zentrale Problem / die Hauptdiagnose?"
          className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
        />
        <div className="mt-2">
          <VoiceRecorder
            onTranscriptReady={(d) =>
              setMainProblem((p) => (p ? `${p} ${d.transcript}` : d.transcript))
            }
          />
        </div>
      </div>

      {/* 6 Thematic Fields */}
      <div data-ai-stream="true" className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 text-lg">Thematische Felder</h2>
          <button
            type="button"
            onClick={() => setShowAiSuggestion(!showAiSuggestion)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[length:200%_200%] text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
            style={{
              backgroundImage:
                "linear-gradient(135deg, #FF006E, #FF4500, #FF9900, #FFD700, #00DD44, #00BBFF, #7B2FFF, #FF006E)",
            }}
          >
            <span>KI-Vorschlag generieren</span>
          </button>
        </div>
        {showAiSuggestion && (
          <p className="text-sm text-gray-600 mb-3">
            KI generiert Vorschläge basierend auf den eingegebenen Daten...
          </p>
        )}
      </div>
      {SIS_FIELDS.map((field) => {
        const data = formData[field.id]!;
        return (
          <div
            key={field.id}
            className={`bg-white rounded-xl border p-4 ${
              data.risk === "hoch"
                ? "border-danger-200"
                : data.risk === "mittel"
                  ? "border-warning-200"
                  : "border-gray-200"
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">{field.label}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{field.description}</p>
              </div>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ml-2 flex-shrink-0 ${RISK_BADGE[data.risk]}`}
              >
                {data.risk}
              </span>
            </div>

            <textarea
              value={data.assessment}
              onChange={(e) => updateField(field.id, "assessment", e.target.value)}
              rows={2}
              placeholder="Befund / Beobachtung..."
              className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent mb-2"
            />
            <div className="mb-3">
              <VoiceRecorder
                onTranscriptReady={(d) =>
                  updateField(
                    field.id,
                    "assessment",
                    data.assessment ? `${data.assessment} ${d.transcript}` : d.transcript
                  )
                }
              />
            </div>

            <div className="flex gap-2 mb-3">
              {(["niedrig", "mittel", "hoch"] as RiskLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => updateField(field.id, "risk", level)}
                  className={[
                    "flex-1 py-2 px-2 rounded-lg text-xs font-semibold border transition-colors",
                    data.risk === level
                      ? `${RISK_COLORS[level]} border-current`
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100",
                  ].join(" ")}
                >
                  {level}
                </button>
              ))}
            </div>

            {data.risk !== "niedrig" && (
              <textarea
                value={data.measures}
                onChange={(e) => updateField(field.id, "measures", e.target.value)}
                rows={2}
                placeholder="Abgeleitete Maßnahmen..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            )}
          </div>
        );
      })}

      {/* Derived Measures Summary */}
      {derivedMeasures.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <button
            type="button"
            className="flex items-center justify-between w-full text-left"
            onClick={() => setShowMeasures(!showMeasures)}
          >
            <h2 className="font-semibold text-gray-900">
              Abgeleitete Maßnahmen ({derivedMeasures.length})
            </h2>
            <span className="text-gray-400">{showMeasures ? "▲" : "▼"}</span>
          </button>
          {showMeasures && (
            <div className="mt-3 space-y-2">
              {derivedMeasures.map((m) => (
                <div key={`${m.field}-${m.risk}`} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${RISK_BADGE[m.risk]}`}
                    >
                      {m.risk}
                    </span>
                    <span className="text-xs font-medium text-gray-700">{m.field}</span>
                  </div>
                  {m.measures && <p className="text-sm text-gray-600">{m.measures}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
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
