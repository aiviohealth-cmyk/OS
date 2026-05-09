"use client";

import { useState, useId, type KeyboardEvent } from "react";
import type { SetupData } from "../SetupWizard";

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onBack: () => void;
}

export default function Step1Standort({ data, onNext, onBack }: Props) {
  const uid = useId();
  const [modus, setModus] = useState<"plz" | "radius">(
    data.einzugsgebietModus ?? "plz",
  );
  const [plzList, setPlzList] = useState<string[]>(data.einzugsgebietPlz ?? []);
  const [plzInput, setPlzInput] = useState("");
  const [radius, setRadius] = useState(data.einzugsgebietRadius ?? 10);
  const [plzError, setPlzError] = useState("");
  const [submitError, setSubmitError] = useState("");

  function addPlz(raw: string) {
    const val = raw.trim();
    if (!val) return;
    if (!/^\d{5}$/.test(val)) {
      setPlzError("5-stellige PLZ eingeben");
      return;
    }
    if (plzList.includes(val)) {
      setPlzError("PLZ bereits hinzugefügt");
      return;
    }
    setPlzList((prev: string[]) => [...prev, val]);
    setPlzInput("");
    setPlzError("");
  }

  function removePlz(code: string) {
    setPlzList((prev: string[]) => prev.filter((p: string) => p !== code));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addPlz(plzInput);
    }
  }

  function handleSubmit() {
    if (modus === "plz" && plzList.length === 0) {
      setSubmitError("Mindestens eine PLZ hinzufügen");
      return;
    }
    onNext({
      einzugsgebietModus: modus,
      einzugsgebietPlz: modus === "plz" ? plzList : undefined,
      einzugsgebietRadius: modus === "radius" ? radius : undefined,
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Standort &amp; Einzugsgebiet
        </h2>
        <p className="text-sm text-slate-500">
          Definieren Sie, in welchem Gebiet Sie tätig sind.
        </p>
      </div>

      {/* Mode toggle */}
      {/* biome-ignore lint/a11y/useSemanticElements: role=group on div is correct for a button group, no semantic HTML equivalent */}
      <div role="group" aria-label="Einzugsgebiet-Modus" className="flex gap-2">
        {(["plz", "radius"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setModus(m);
              setSubmitError("");
            }}
            className={`flex-1 min-h-[44px] rounded-lg border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              modus === m
                ? "bg-blue-600 border-blue-600 text-white"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
            aria-pressed={modus === m}
          >
            {m === "plz" ? "PLZ-Liste" : "Radius (km)"}
          </button>
        ))}
      </div>

      {modus === "plz" && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor={`${uid}-plz-input`}
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              PLZ hinzufügen
            </label>
            <div className="flex gap-2">
              <input
                id={`${uid}-plz-input`}
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={plzInput}
                onChange={(e) => {
                  setPlzInput(e.target.value);
                  setPlzError("");
                }}
                onKeyDown={handleKeyDown}
                placeholder="z.B. 50667"
                className={`flex-1 px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent min-h-[44px] transition-colors ${
                  plzError
                    ? "border-red-400 focus:ring-red-400"
                    : "border-slate-300 focus:ring-blue-500"
                }`}
                aria-describedby={plzError ? `${uid}-plz-err` : undefined}
              />
              <button
                type="button"
                onClick={() => addPlz(plzInput)}
                className="px-4 min-h-[44px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                aria-label="PLZ hinzufügen"
              >
                +
              </button>
            </div>
            {plzError && (
              <p
                id={`${uid}-plz-err`}
                role="alert"
                className="mt-1 text-xs text-red-600"
              >
                {plzError}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-400">
              Enter oder Komma zum Hinzufügen
            </p>
          </div>

          {plzList.length > 0 && (
            <div
              className="flex flex-wrap gap-2"
              aria-label="Hinzugefügte PLZ-Codes"
            >
              {plzList.map((code: string) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-medium"
                >
                  {code}
                  <button
                    type="button"
                    onClick={() => removePlz(code)}
                    className="ml-0.5 hover:text-blue-600 focus-visible:outline-none"
                    aria-label={`PLZ ${code} entfernen`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {modus === "radius" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor={`${uid}-radius`}
              className="text-sm font-medium text-slate-700"
            >
              Radius
            </label>
            <span className="text-sm font-semibold text-blue-600">
              {radius} km
            </span>
          </div>
          <input
            id={`${uid}-radius`}
            type="range"
            min={1}
            max={100}
            step={1}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>1 km</span>
            <span>100 km</span>
          </div>
        </div>
      )}

      {submitError && (
        <p role="alert" className="text-xs text-red-600">
          {submitError}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/3 min-h-[48px] bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          ← Zurück
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="flex-1 min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}
