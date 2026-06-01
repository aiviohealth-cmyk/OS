"use client";

import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { useId, useState } from "react";
import type { SetupData } from "../SetupWizard";

interface Fahrzeug {
  id: string;
  marke: string;
  modell: string;
  kennzeichen: string;
  sitze: number;
  elektro: boolean;
}

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onSkip: () => void;
  onBack: () => void;
}

type FahrzeugForm = Omit<Fahrzeug, "id">;
type FahrzeugErrors = Partial<Record<"marke" | "modell" | "kennzeichen", string>>;

const EMPTY_FORM = (): FahrzeugForm => ({
  marke: "",
  modell: "",
  kennzeichen: "",
  sitze: 5,
  elektro: false,
});

function FahrzeugForm({
  onAdd,
  onCancel,
}: {
  onAdd: (f: FahrzeugForm) => void;
  onCancel: () => void;
}) {
  const uid = useId();
  const [form, setForm] = useState<FahrzeugForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FahrzeugErrors>({});

  function validate() {
    const e: typeof errors = {};
    if (!form.marke.trim()) e.marke = "Pflichtfeld";
    if (!form.modell.trim()) e.modell = "Pflichtfeld";
    if (!form.kennzeichen.trim()) e.kennzeichen = "Pflichtfeld";
    return e;
  }

  function handleAdd() {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    onAdd({
      ...form,
      marke: form.marke.trim(),
      modell: form.modell.trim(),
      kennzeichen: form.kennzeichen.trim().toUpperCase(),
    });
  }

  const inputBase =
    "w-full px-3 py-2.5 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent min-h-[44px]";

  return (
    <div className="rounded-xl border border-[var(--brand-mist)] bg-[var(--brand-mist)] p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-800">Fahrzeug hinzufügen</h3>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-marke`} className="block text-xs font-medium text-gray-700 mb-1">
            Marke <span className="text-red-500">*</span>
          </label>
          <input
            id={`${uid}-marke`}
            value={form.marke}
            onChange={(e) => {
              setForm((p: FahrzeugForm) => ({ ...p, marke: e.target.value }));
              setErrors((p: FahrzeugErrors) => ({ ...p, marke: undefined }));
            }}
            placeholder="VW"
            className={`${inputBase} ${errors.marke ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-[var(--color-info)]"}`}
          />
          {errors.marke && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.marke}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${uid}-modell`} className="block text-xs font-medium text-gray-700 mb-1">
            Modell <span className="text-red-500">*</span>
          </label>
          <input
            id={`${uid}-modell`}
            value={form.modell}
            onChange={(e) => {
              setForm((p: FahrzeugForm) => ({ ...p, modell: e.target.value }));
              setErrors((p: FahrzeugErrors) => ({ ...p, modell: undefined }));
            }}
            placeholder="Caddy"
            className={`${inputBase} ${errors.modell ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-[var(--color-info)]"}`}
          />
          {errors.modell && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.modell}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`${uid}-kennzeichen`}
            className="block text-xs font-medium text-gray-700 mb-1"
          >
            Kennzeichen <span className="text-red-500">*</span>
          </label>
          <input
            id={`${uid}-kennzeichen`}
            value={form.kennzeichen}
            onChange={(e) => {
              setForm((p: FahrzeugForm) => ({
                ...p,
                kennzeichen: e.target.value,
              }));
              setErrors((p: FahrzeugErrors) => ({
                ...p,
                kennzeichen: undefined,
              }));
            }}
            placeholder="K-AB 1234"
            className={`${inputBase} uppercase ${errors.kennzeichen ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-[var(--color-info)]"}`}
          />
          {errors.kennzeichen && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.kennzeichen}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${uid}-sitze`} className="block text-xs font-medium text-gray-700 mb-1">
            Sitze
          </label>
          <input
            id={`${uid}-sitze`}
            type="number"
            min={1}
            max={20}
            value={form.sitze}
            onChange={(e) =>
              setForm((p: FahrzeugForm) => ({
                ...p,
                sitze: Number(e.target.value),
              }))
            }
            className={`${inputBase} border-gray-300 focus:ring-[var(--color-info)]`}
          />
        </div>
      </div>

      <ToggleSwitch
        checked={form.elektro}
        onCheckedChange={(checked) =>
          setForm((p: FahrzeugForm) => ({
            ...p,
            elektro: checked,
          }))
        }
        label="Elektrofahrzeug"
      />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 min-h-[44px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] transition-colors"
        >
          + Fahrzeug
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 min-h-[44px] bg-white text-gray-600 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Abbrechen
        </button>
      </div>
    </div>
  );
}

export default function Step5Fahrzeuge({ data, onNext, onSkip, onBack }: Props) {
  const [fahrzeuge, setFahrzeuge] = useState<Fahrzeug[]>(
    (data.fahrzeuge ?? []).map((f, i) => ({ ...f, id: `existing-${i}` }))
  );
  const [showForm, setShowForm] = useState(false);

  function addFahrzeug(f: FahrzeugForm) {
    setFahrzeuge((prev: Fahrzeug[]) => [...prev, { ...f, id: `fz-${Date.now()}` }]);
    setShowForm(false);
  }

  function removeFahrzeug(id: string) {
    setFahrzeuge((prev: Fahrzeug[]) => prev.filter((f: Fahrzeug) => f.id !== id));
  }

  function handleNext() {
    onNext({
      fahrzeuge: fahrzeuge.map(({ marke, modell, kennzeichen, sitze, elektro }: Fahrzeug) => ({
        marke,
        modell,
        kennzeichen,
        sitze,
        elektro,
      })),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Fahrzeuge</h2>
        <p className="text-sm text-gray-500">
          Erfassen Sie Ihren Fuhrpark. Dieser Schritt ist optional.
        </p>
      </div>

      {fahrzeuge.length > 0 && (
        <ul className="space-y-2" aria-label="Fahrzeugliste">
          {fahrzeuge.map((f: Fahrzeug) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-gray-200 bg-gray-50"
            >
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {f.marke} {f.modell}
                  {f.elektro && (
                    <span className="ml-2 px-1.5 py-0.5 text-xs rounded bg-green-100 text-green-700 font-medium">
                      E
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500">
                  {f.kennzeichen} · {f.sitze} Sitze
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeFahrzeug(f.id)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                aria-label={`${f.marke} ${f.modell} entfernen`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      {showForm ? (
        <FahrzeugForm onAdd={addFahrzeug} onCancel={() => setShowForm(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="w-full min-h-[44px] border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-gray-400 hover:text-[var(--brand-ink)] transition-colors"
        >
          + Fahrzeug
        </button>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/4 min-h-[48px] bg-white text-gray-700 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          ←
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="flex-1 min-h-[48px] bg-white text-gray-600 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Überspringen
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 min-h-[48px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info)] focus-visible:ring-offset-2"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}
