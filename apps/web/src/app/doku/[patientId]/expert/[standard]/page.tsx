// @ts-nocheck
"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { OfflineIndicator } from "@/components/offline-indicator";
import { saveExpertAssessmentOffline, type OfflineExpertAssessment } from "@/lib/offline/vitals-db";

type StandardType = "DEKUBITUS" | "STURZ" | "ERNAEHRUNG" | "SCHMERZ" | "KONTINENZ" | "WUNDEN";

const STANDARD_LABELS: Record<StandardType, string> = {
  DEKUBITUS: "Dekubitusprophylaxe",
  STURZ: "Sturzprophylaxe",
  ERNAEHRUNG: "Ernährungsmanagement",
  SCHMERZ: "Schmerzmanagement",
  KONTINENZ: "Kontinenzförderung",
  WUNDEN: "Wundversorgung",
};

const ALL_STANDARDS: StandardType[] = [
  "DEKUBITUS",
  "STURZ",
  "ERNAEHRUNG",
  "SCHMERZ",
  "KONTINENZ",
  "WUNDEN",
];

// ─── DEKUBITUS: Braden-Skala ─────────────────────────────────────────────────

const BRADEN_CATEGORIES = [
  {
    id: "sensoryPerception",
    label: "Sensorisches Empfindungsvermögen",
    options: [
      { value: 1, label: "Vollständig eingeschränkt" },
      { value: 2, label: "Stark eingeschränkt" },
      { value: 3, label: "Leicht eingeschränkt" },
      { value: 4, label: "Nicht eingeschränkt" },
    ],
  },
  {
    id: "moisture",
    label: "Feuchtigkeit",
    options: [
      { value: 1, label: "Ständig feucht" },
      { value: 2, label: "Sehr feucht" },
      { value: 3, label: "Gelegentlich feucht" },
      { value: 4, label: "Selten feucht" },
    ],
  },
  {
    id: "activity",
    label: "Aktivität",
    options: [
      { value: 1, label: "Bettlägerig" },
      { value: 2, label: "Rollstuhlabhängig" },
      { value: 3, label: "Geht gelegentlich" },
      { value: 4, label: "Geht häufig" },
    ],
  },
  {
    id: "mobility",
    label: "Mobilität",
    options: [
      { value: 1, label: "Vollständig immobil" },
      { value: 2, label: "Stark eingeschränkt" },
      { value: 3, label: "Leicht eingeschränkt" },
      { value: 4, label: "Nicht eingeschränkt" },
    ],
  },
  {
    id: "nutrition",
    label: "Ernährung",
    options: [
      { value: 1, label: "Sehr schlechte Ernährung" },
      { value: 2, label: "Unzureichend" },
      { value: 3, label: "Ausreichend" },
      { value: 4, label: "Gut" },
    ],
  },
  {
    id: "frictionShear",
    label: "Reibung und Scherkräfte",
    options: [
      { value: 1, label: "Problem" },
      { value: 2, label: "Potenzielles Problem" },
      { value: 3, label: "Kein Problem" },
    ],
  },
] as const;

// ─── MNA: Mini Nutritional Assessment ────────────────────────────────────────

const MNA_ITEMS = [
<<<<<<< HEAD
  { id: "q1", label: "Hat in den letzten 3 Monaten Nahrungsaufnahme abgenommen?", max: 2 },
  { id: "q2", label: "Gewichtsverlust in den letzten 3 Monaten?", max: 3 },
  { id: "q3", label: "Mobilität", max: 2 },
  { id: "q4", label: "Akute Erkrankung oder Stress in den letzten 3 Monaten?", max: 2 },
=======
  {
    id: "q1",
    label: "Hat in den letzten 3 Monaten Nahrungsaufnahme abgenommen?",
    max: 2,
  },
  { id: "q2", label: "Gewichtsverlust in den letzten 3 Monaten?", max: 3 },
  { id: "q3", label: "Mobilität", max: 2 },
  {
    id: "q4",
    label: "Akute Erkrankung oder Stress in den letzten 3 Monaten?",
    max: 2,
  },
>>>>>>> develop
  { id: "q5", label: "Neuropsychologische Probleme?", max: 2 },
  { id: "q6", label: "BMI (kg/m²)", max: 3 },
] as const;

// ─── KONTINENZ ────────────────────────────────────────────────────────────────

const KONTINENZ_PROFILES = [
  "Unabhängig kontinent",
  "Abhängig kontinent",
  "Unabhängig inkontinent (kompensiert)",
  "Abhängig inkontinent (kompensiert)",
  "Nicht kompensierte Inkontinenz",
] as const;

function getRiskLabel(score: number, standard: StandardType): { label: string; color: string } {
  if (standard === "DEKUBITUS") {
    if (score <= 9) return { label: "Sehr hohes Risiko", color: "text-red-600 bg-red-100" };
    if (score <= 12) return { label: "Hohes Risiko", color: "text-red-500 bg-red-50" };
<<<<<<< HEAD
    if (score <= 14) return { label: "Mittleres Risiko", color: "text-yellow-600 bg-yellow-100" };
    return { label: "Kein erhöhtes Risiko", color: "text-green-600 bg-green-100" };
=======
    if (score <= 14)
      return {
        label: "Mittleres Risiko",
        color: "text-yellow-600 bg-yellow-100",
      };
    return {
      label: "Kein erhöhtes Risiko",
      color: "text-green-600 bg-green-100",
    };
>>>>>>> develop
  }
  if (standard === "ERNAEHRUNG") {
    if (score < 8) return { label: "Mangelernährt", color: "text-red-600 bg-red-100" };
    if (score < 12)
<<<<<<< HEAD
      return { label: "Risiko der Mangelernährung", color: "text-yellow-600 bg-yellow-100" };
=======
      return {
        label: "Risiko der Mangelernährung",
        color: "text-yellow-600 bg-yellow-100",
      };
>>>>>>> develop
    return { label: "Normal", color: "text-green-600 bg-green-100" };
  }
  if (standard === "SCHMERZ") {
    if (score >= 7) return { label: "Starke Schmerzen", color: "text-red-600 bg-red-100" };
<<<<<<< HEAD
    if (score >= 4) return { label: "Moderate Schmerzen", color: "text-yellow-600 bg-yellow-100" };
    return { label: "Leichte / Keine Schmerzen", color: "text-green-600 bg-green-100" };
=======
    if (score >= 4)
      return {
        label: "Moderate Schmerzen",
        color: "text-yellow-600 bg-yellow-100",
      };
    return {
      label: "Leichte / Keine Schmerzen",
      color: "text-green-600 bg-green-100",
    };
>>>>>>> develop
  }
  return { label: "—", color: "text-gray-600 bg-gray-100" };
}

export default function ExpertStandardPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;
  const standard = (params?.standard as string)?.toUpperCase() as StandardType;

  const [isOnline, setIsOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // DEKUBITUS state
  const [bradenScores, setBradenScores] = useState<Record<string, number>>({});
  const [lagerungsplan, setLagerungsplan] = useState("");
  const [hautinspektion, setHautinspektion] = useState("");

  // STURZ state
  const [tug, setTug] = useState<number | null>(null);
  const [tugRunning, setTugRunning] = useState(false);
  const [tugStart, setTugStart] = useState<number | null>(null);
  const [sturzMeasures, setSturzMeasures] = useState<string[]>([""]);

  // ERNAEHRUNG state
  const [mnaScores, setMnaScores] = useState<Record<string, number>>({});
  const [bmiWeight, setBmiWeight] = useState("");
  const [bmiHeight, setBmiHeight] = useState("");
  const [trinkprotokoll, setTrinkprotokoll] = useState("");

  // SCHMERZ state
  const [nrsScore, setNrsScore] = useState(0);
  const [schmerztagebuch, setSchmerztagebuch] = useState("");
  const [bedarfsmedikation, setBedarfsmedikation] = useState("");

  // KONTINENZ state
  const [kontinenzProfil, setKontinenzProfil] = useState("");
  const [miktionsprotokoll, setMiktionsprotokoll] = useState("");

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

  if (!ALL_STANDARDS.includes(standard)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Unbekannter Expertenstandard: {standard}</p>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-blue-600 hover:underline"
          >
            Zurück
          </button>
        </div>
      </div>
    );
  }

  if (standard === "WUNDEN") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center max-w-sm">
          <div className="text-4xl mb-4">🩹</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Wundversorgung</h2>
          <p className="text-sm text-gray-500 mb-6">
            Die detaillierte Wunddokumentation ist im Wunden-Modul verfügbar.
          </p>
          <Link
            href={`/doku/${patientId}/wounds`}
            className="block w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 text-sm"
          >
            Zur Wunddokumentation
          </Link>
        </div>
      </div>
    );
  }

  const bradenTotal = Object.values(bradenScores).reduce((a, b) => a + b, 0);
  const mnaTotal = Object.values(mnaScores).reduce((a, b) => a + b, 0);

  const currentScore =
    standard === "DEKUBITUS" ? bradenTotal : standard === "ERNAEHRUNG" ? mnaTotal : nrsScore;
  const riskInfo = getRiskLabel(currentScore, standard);

  const handleTugStart = () => {
    setTugStart(Date.now());
    setTugRunning(true);
    setTug(null);
  };

  const handleTugStop = () => {
    if (tugStart) {
      setTug(Math.round((Date.now() - tugStart) / 100) / 10);
    }
    setTugRunning(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const data: Record<string, unknown> = {};
      if (standard === "DEKUBITUS") {
        data.bradenScores = bradenScores;
        data.bradenTotal = bradenTotal;
        data.lagerungsplan = lagerungsplan;
        data.hautinspektion = hautinspektion;
      } else if (standard === "STURZ") {
        data.tug = tug;
        data.measures = sturzMeasures.filter(Boolean);
      } else if (standard === "ERNAEHRUNG") {
        data.mnaScores = mnaScores;
        data.mnaTotal = mnaTotal;
        data.bmi =
          bmiWeight && bmiHeight
            ? (Number(bmiWeight) / (Number(bmiHeight) / 100) ** 2).toFixed(1)
            : null;
        data.trinkprotokoll = trinkprotokoll;
      } else if (standard === "SCHMERZ") {
        data.nrsScore = nrsScore;
        data.schmerztagebuch = schmerztagebuch;
        data.bedarfsmedikation = bedarfsmedikation;
      } else if (standard === "KONTINENZ") {
        data.kontinenzProfil = kontinenzProfil;
        data.miktionsprotokoll = miktionsprotokoll;
      }

      const entry: OfflineExpertAssessment = {
        clientId: crypto.randomUUID(),
        patientId,
        standardType: standard,
        assessmentDate: new Date().toISOString().slice(0, 10),
        data,
        score: currentScore || undefined,
        riskLevel:
          riskInfo.label.includes("hoch") ||
          riskInfo.label.includes("stark") ||
          riskInfo.label.includes("Mangelernährt") ||
          riskInfo.label.includes("Stark")
            ? "HIGH"
            : riskInfo.label.includes("Mittleres") ||
                riskInfo.label.includes("Risiko") ||
                riskInfo.label.includes("Moderate")
              ? "MEDIUM"
              : "LOW",
        status: "pending",
        createdAt: new Date().toISOString(),
        retryCount: 0,
      };

      await saveExpertAssessmentOffline(entry);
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
          <h1 className="text-lg font-semibold text-gray-900">{STANDARD_LABELS[standard]}</h1>
          <p className="text-xs text-gray-500">Expertenstandard Assessment</p>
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

      {/* Standard Switcher */}
      <div className="bg-white border-b border-gray-100">
        <div className="flex overflow-x-auto px-4 gap-1 py-2">
          {ALL_STANDARDS.filter((s) => s !== "WUNDEN").map((s) => (
            <Link
              key={s}
              href={`/doku/${patientId}/expert/${s}`}
              className={[
                "flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                s === standard
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200",
              ].join(" ")}
            >
              {STANDARD_LABELS[s].split("p")[0]}
            </Link>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {success && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
            Assessment gespeichert{!isOnline ? " (offline)" : ""}
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Score Summary */}
        {(standard === "DEKUBITUS" || standard === "ERNAEHRUNG" || standard === "SCHMERZ") && (
          <div
            className={`rounded-xl border p-4 ${riskInfo.color} border-current border-opacity-30`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Gesamtscore</p>
                <p className="text-3xl font-bold">{currentScore}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{riskInfo.label}</p>
                {standard === "DEKUBITUS" && (
                  <p className="text-xs opacity-75">
                    max.{" "}
                    {BRADEN_CATEGORIES.reduce(
                      (a, c) => a + (c.options[c.options.length - 1]?.value ?? 0),
                      0
                    )}{" "}
                    Punkte
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─── DEKUBITUS ─────────────────────────────────────────────── */}
        {standard === "DEKUBITUS" && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-4">Braden-Skala</h2>
              <div className="space-y-4">
                {BRADEN_CATEGORIES.map((cat) => (
                  <div key={cat.id}>
                    <p className="text-sm font-medium text-gray-700 mb-2">{cat.label}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {cat.options.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
<<<<<<< HEAD
                          onClick={() => setBradenScores((p) => ({ ...p, [cat.id]: opt.value }))}
=======
                          onClick={() =>
                            setBradenScores((p) => ({
                              ...p,
                              [cat.id]: opt.value,
                            }))
                          }
>>>>>>> develop
                          className={[
                            "p-2.5 rounded-lg border text-left text-xs transition-colors",
                            bradenScores[cat.id] === opt.value
                              ? "bg-blue-600 text-white border-blue-600"
                              : "border-gray-200 text-gray-700 hover:border-blue-300",
                          ].join(" ")}
                        >
                          <span className="font-bold">{opt.value}</span> — {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Lagerungsplan</h2>
              <textarea
                value={lagerungsplan}
                onChange={(e) => setLagerungsplan(e.target.value)}
                rows={3}
                placeholder="Lagerungsintervall, Hilfsmittel, Besonderheiten..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Hautinspektion</h2>
              <textarea
                value={hautinspektion}
                onChange={(e) => setHautinspektion(e.target.value)}
                rows={3}
                placeholder="Befund der Hautinspektion (Rötungen, Druckstellen, Mazerationen...)..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </>
        )}

        {/* ─── STURZ ─────────────────────────────────────────────────── */}
        {standard === "STURZ" && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-2">Timed Up and Go (TUG)</h2>
              <p className="text-xs text-gray-500 mb-4">
                Patient vom Stuhl aufstehen, 3 Meter gehen, umdrehen, zurückgehen und hinsetzen.
              </p>
              <div className="flex items-center gap-4">
                <div className="flex-1 text-center">
                  <p className="text-4xl font-bold text-gray-900">
                    {tugRunning
                      ? `${((Date.now() - (tugStart ?? Date.now())) / 1000).toFixed(1)}s`
                      : tug !== null
                        ? `${tug}s`
                        : "—"}
                  </p>
                  {tug !== null && (
                    <p
                      className={`text-sm font-medium mt-1 ${tug >= 20 ? "text-red-600" : tug >= 12 ? "text-yellow-600" : "text-green-600"}`}
                    >
                      {tug >= 20
                        ? "Hohes Sturzrisiko"
                        : tug >= 12
                          ? "Erhöhtes Risiko"
                          : "Normalbefund"}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {!tugRunning ? (
                    <button
                      type="button"
                      onClick={handleTugStart}
                      className="px-6 py-3 bg-green-600 text-white rounded-xl font-semibold text-sm hover:bg-green-700 active:bg-green-800"
                    >
                      Start
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleTugStop}
                      className="px-6 py-3 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700 active:bg-red-800"
                    >
                      Stop
                    </button>
                  )}
                  {tug !== null && !tugRunning && (
                    <button
                      type="button"
                      onClick={() => {
                        setTug(null);
                        setTugStart(null);
                      }}
                      className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs hover:bg-gray-50"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-gray-900">Sturzpräventionsmaßnahmen</h2>
                <button
                  type="button"
                  onClick={() => setSturzMeasures((p) => [...p, ""])}
                  className="text-sm text-blue-600 font-medium hover:underline"
                >
                  + Hinzufügen
                </button>
              </div>
              <div className="space-y-2">
                {sturzMeasures.map((m, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: dynamic list with no stable key
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={m}
                      onChange={(e) => {
                        const copy = [...sturzMeasures];
                        copy[i] = e.target.value;
                        setSturzMeasures(copy);
                      }}
                      placeholder={`Maßnahme ${i + 1}...`}
                      className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {sturzMeasures.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSturzMeasures((p) => p.filter((_, j) => j !== i))}
                        className="text-gray-400 hover:text-red-500 px-2"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ─── ERNAEHRUNG ────────────────────────────────────────────── */}
        {standard === "ERNAEHRUNG" && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-4">
                MNA-Fragebogen (Mini Nutritional Assessment)
              </h2>
              <div className="space-y-4">
                {MNA_ITEMS.map((item) => (
                  <div key={item.id}>
                    <p className="text-sm font-medium text-gray-700 mb-2">{item.label}</p>
                    <div className="flex gap-2">
                      {[...Array(item.max + 1).keys()].map((score) => (
                        <button
                          key={`mna-${item.id}-score-${score}`}
                          type="button"
                          onClick={() => setMnaScores((p) => ({ ...p, [item.id]: score }))}
                          className={[
                            "flex-1 py-2 rounded-lg border text-sm font-semibold transition-colors",
                            mnaScores[item.id] === score
                              ? "bg-blue-600 text-white border-blue-600"
                              : "border-gray-200 text-gray-700 hover:border-blue-300",
                          ].join(" ")}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">BMI-Rechner</h2>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label
                    htmlFor="bmi-weight"
                    className="block text-xs font-medium text-gray-700 mb-1"
                  >
                    Gewicht (kg)
                  </label>
                  <input
                    id="bmi-weight"
                    type="number"
                    value={bmiWeight}
                    onChange={(e) => setBmiWeight(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    inputMode="decimal"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bmi-height"
                    className="block text-xs font-medium text-gray-700 mb-1"
                  >
                    Größe (cm)
                  </label>
                  <input
                    id="bmi-height"
                    type="number"
                    value={bmiHeight}
                    onChange={(e) => setBmiHeight(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    inputMode="decimal"
                  />
                </div>
              </div>
              {bmiWeight && bmiHeight && (
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-sm text-blue-700 font-medium">
                    BMI: {(Number(bmiWeight) / (Number(bmiHeight) / 100) ** 2).toFixed(1)} kg/m²
                  </p>
                </div>
              )}
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Trinkprotokoll</h2>
              <textarea
                value={trinkprotokoll}
                onChange={(e) => setTrinkprotokoll(e.target.value)}
                rows={3}
                placeholder="Flüssigkeitsbilanz, Besonderheiten beim Trinken..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </>
        )}

        {/* ─── SCHMERZ ───────────────────────────────────────────────── */}
        {standard === "SCHMERZ" && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-4">Schmerzintensität (NRS)</h2>
              <div className="mb-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Kein Schmerz</span>
                  <span>Stärkster Schmerz</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={nrsScore}
                  onChange={(e) => setNrsScore(Number(e.target.value))}
                  className="w-full h-3 accent-blue-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  {Array.from({ length: 11 }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: NRS scale markers 0-10, index equals value
                    <span key={i}>{i}</span>
                  ))}
                </div>
              </div>
              <div className={`text-center p-3 rounded-lg ${riskInfo.color}`}>
                <span className="text-2xl font-bold">{nrsScore}</span>
                <span className="text-sm font-medium ml-2">{riskInfo.label}</span>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Schmerztagebuch</h2>
              <textarea
                value={schmerztagebuch}
                onChange={(e) => setSchmerztagebuch(e.target.value)}
                rows={3}
                placeholder="Schmerzbeschreibung, Lokalisation, Qualität, Auslöser, Linderung..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Bedarfsmedikation</h2>
              <textarea
                value={bedarfsmedikation}
                onChange={(e) => setBedarfsmedikation(e.target.value)}
                rows={2}
                placeholder="Medikament, Dosis, Zeitpunkt der Gabe..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </>
        )}

        {/* ─── KONTINENZ ─────────────────────────────────────────────── */}
        {standard === "KONTINENZ" && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Kontinenzprofil</h2>
              <div className="space-y-2">
                {KONTINENZ_PROFILES.map((profile) => (
                  <button
                    key={profile}
                    type="button"
                    onClick={() => setKontinenzProfil(profile)}
                    className={[
                      "w-full text-left p-3 rounded-lg border text-sm transition-colors",
                      kontinenzProfil === profile
                        ? "bg-blue-600 text-white border-blue-600"
                        : "border-gray-200 text-gray-700 hover:border-blue-300",
                    ].join(" ")}
                  >
                    {profile}
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Miktionsprotokoll</h2>
              <textarea
                value={miktionsprotokoll}
                onChange={(e) => setMiktionsprotokoll(e.target.value)}
                rows={4}
                placeholder="Miktionsfrequenz, Uhrzeit, Menge, Inkontinenz-Episoden..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
}
