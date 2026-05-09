"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { createEstimate, leistungsartLabel } from "@/lib/api/kv";
import type {
  Leistungsart,
  CreateEstimateInput,
  UnitType,
  Frequency,
} from "@/lib/api/kv";

const LEISTUNGSARTEN: Leistungsart[] = [
  "privatleistung",
  "sgb_xi_grundpflege",
  "sgb_xi_behandlungspflege",
  "sgb_xi_hauswirtschaft",
];

interface ItemDraft {
  _key: string;
  description: string;
  priceCents: string;
  unit: UnitType;
  frequency: Frequency;
  unitsPerPeriod: string;
}

const newItemDraft = (): ItemDraft => ({
  _key: crypto.randomUUID(),
  description: "",
  priceCents: "",
  unit: "einsatz",
  frequency: "weekly",
  unitsPerPeriod: "1",
});

const STEPS = ["Patient", "Leistungsart", "Positionen", "Überprüfen"];

export const KvForm: React.FC = () => {
  const router = useRouter();

  // Step state
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Patient
  const [patientId, setPatientId] = useState("");

  // Step 2: Leistungsart + validity
  const [leistungsart, setLeistungsart] =
    useState<Leistungsart>("sgb_xi_grundpflege");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [notes, setNotes] = useState("");

  // Step 3: Items
  const [items, setItems] = useState<ItemDraft[]>([newItemDraft()]);

  const addItem = () => setItems((prev) => [...prev, newItemDraft()]);
  const removeItem = (key: string) =>
    setItems((prev) => prev.filter((i) => i._key !== key));
  const updateItem = (key: string, field: keyof ItemDraft, value: string) =>
    setItems((prev) =>
      prev.map((i) => (i._key === key ? { ...i, [field]: value } : i)),
    );

  const validateStep = (): boolean => {
    setError(null);
    if (step === 0 && !patientId.trim()) {
      setError("Bitte Patienten-ID eingeben.");
      return false;
    }
    if (step === 1 && (!validFrom || !validTo)) {
      setError("Bitte Gültigkeitszeitraum angeben.");
      return false;
    }
    if (step === 2) {
      const invalid = items.find((i) => !i.description.trim() || !i.priceCents);
      if (invalid) {
        setError("Bitte alle Positionen vollständig ausfüllen.");
        return false;
      }
    }
    return true;
  };

  const next = () => {
    if (!validateStep()) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: CreateEstimateInput = {
        patientId: patientId.trim(),
        leistungsart,
        validFrom,
        validTo,
        notes: notes.trim() || undefined,
        items: items.map((i, idx) => ({
          description: i.description.trim(),
          priceCents: Math.round(Number.parseFloat(i.priceCents) * 100),
          unit: i.unit,
          frequency: i.frequency,
          unitsPerPeriod: Number.parseInt(i.unitsPerPeriod, 10) || 1,
          position: idx,
        })),
      };
      const created = await createEstimate(payload);
      router.push(`/kv/${created.id}`);
    } catch {
      setError("KV konnte nicht erstellt werden. Bitte erneut versuchen.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/kv")}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-400"
            aria-label="Zurück"
          >
            ←
          </button>
          <div className="flex-1">
            <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
              Neuer KV
            </h1>
          </div>
        </div>

        {/* Progress */}
        <div
          className="flex items-center gap-1 mt-3 px-1"
          aria-label={`Schritt ${step + 1} von ${STEPS.length}`}
        >
          {STEPS.map((label, i) => (
            <React.Fragment key={label}>
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                    i < step
                      ? "bg-primary-600 text-white"
                      : i === step
                        ? "bg-primary-600 text-white ring-2 ring-primary-200 dark:ring-primary-800"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {i < step ? "✓" : i + 1}
                </div>
                <span className="text-[10px] mt-0.5 text-slate-500 dark:text-slate-400 hidden sm:block">
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 transition-colors ${
                    i < step
                      ? "bg-primary-600"
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {error && (
          <div className="bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-md px-4 py-3 text-sm text-error-700 dark:text-error-300">
            {error}
          </div>
        )}

        {/* Step 0: Patient */}
        {step === 0 && (
          <Card>
            <CardHeader>
              <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                Patient auswählen
              </h2>
            </CardHeader>
            <CardContent>
              <Input
                id="patientId"
                label="Patienten-ID (UUID)"
                type="text"
                placeholder="z.B. 3fa85f64-5717-4562-b3fc-2c963f66afa6"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
              />
            </CardContent>
          </Card>
        )}

        {/* Step 1: Leistungsart + dates */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                Leistungsart & Zeitraum
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {/* biome-ignore lint/a11y/noLabelWithoutControl: group heading for radio options below; each radio has its own label wrapper */}
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Leistungsart
                </label>
                <div className="space-y-2">
                  {LEISTUNGSARTEN.map((la) => (
                    <label
                      key={la}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-primary-400 dark:hover:border-primary-600 transition-colors"
                    >
                      <input
                        type="radio"
                        name="leistungsart"
                        value={la}
                        checked={leistungsart === la}
                        onChange={() => setLeistungsart(la)}
                        className="text-primary-600 min-w-[20px] min-h-[20px]"
                      />
                      <span className="text-sm text-slate-900 dark:text-slate-100">
                        {leistungsartLabel(la)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <Input
                id="validFrom"
                label="Gültig ab"
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
              />
              <Input
                id="validTo"
                label="Gültig bis"
                type="date"
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
              />
              <Input
                id="notes"
                label="Notizen (optional)"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </CardContent>
          </Card>
        )}

        {/* Step 2: Items */}
        {step === 2 && (
          <div className="space-y-4">
            {items.map((item, idx) => (
              <Card key={item._key}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Position {idx + 1}
                    </h3>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(item._key)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-error-500"
                        aria-label={`Position ${idx + 1} entfernen`}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Input
                    id={`desc-${item._key}`}
                    label="Beschreibung"
                    type="text"
                    placeholder="z.B. Grundpflege, Körperpflege"
                    value={item.description}
                    onChange={(e) =>
                      updateItem(item._key, "description", e.target.value)
                    }
                  />
                  <Input
                    id={`price-${item._key}`}
                    label="Preis (€)"
                    type="number"
                    placeholder="z.B. 25.50"
                    value={item.priceCents}
                    onChange={(e) =>
                      updateItem(item._key, "priceCents", e.target.value)
                    }
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      {/* biome-ignore lint/a11y/noLabelWithoutControl: label wraps select via adjacent sibling; dynamic id not feasible in mapped items */}
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Einheit
                      </label>
                      <select
                        className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        value={item.unit}
                        onChange={(e) =>
                          updateItem(
                            item._key,
                            "unit",
                            e.target.value as UnitType,
                          )
                        }
                      >
                        <option value="einsatz">Einsatz</option>
                        <option value="stunde">Stunde</option>
                        <option value="monat">Monat</option>
                        <option value="einheit">Einheit</option>
                      </select>
                    </div>
                    <div>
                      {/* biome-ignore lint/a11y/noLabelWithoutControl: label wraps select via adjacent sibling; dynamic id not feasible in mapped items */}
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Häufigkeit
                      </label>
                      <select
                        className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        value={item.frequency}
                        onChange={(e) =>
                          updateItem(
                            item._key,
                            "frequency",
                            e.target.value as Frequency,
                          )
                        }
                      >
                        <option value="daily">Täglich</option>
                        <option value="weekly">Wöchentlich</option>
                        <option value="as_needed">Bei Bedarf</option>
                      </select>
                    </div>
                  </div>
                  <Input
                    id={`units-${item._key}`}
                    label="Anzahl pro Periode"
                    type="number"
                    value={item.unitsPerPeriod}
                    onChange={(e) =>
                      updateItem(item._key, "unitsPerPeriod", e.target.value)
                    }
                  />
                </CardContent>
              </Card>
            ))}
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={addItem}
            >
              + Position hinzufügen
            </Button>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <div className="space-y-4">
            <Card>
              <CardContent>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Patient
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 text-right max-w-[200px] truncate">
                      {patientId}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Leistungsart
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {leistungsartLabel(leistungsart)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Zeitraum
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {new Date(validFrom).toLocaleDateString("de-DE")} –{" "}
                      {new Date(validTo).toLocaleDateString("de-DE")}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Positionen
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {items.length}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Leistungspositionen
                </h3>
              </CardHeader>
              <CardContent>
                {items.map((item) => (
                  <div
                    key={item._key}
                    className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0 text-sm"
                  >
                    <span className="text-slate-900 dark:text-slate-100">
                      {item.description}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {item.priceCents
                        ? `€${Number.parseFloat(item.priceCents).toFixed(2)}`
                        : "—"}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex gap-3 pt-2">
          {step > 0 && (
            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={prev}
            >
              Zurück
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={next}
            >
              Weiter
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Wird erstellt…" : "KV erstellen"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

KvForm.displayName = "KvForm";
