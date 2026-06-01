"use client";

import { useState } from "react";
import { Form } from "../../molecules/Form";

type AssessmentType = "barthel" | "braden" | "nrs" | "sturzrisiko" | "bmi" | "mini-cog";

interface AssessmentFormProps {
  patientId: string;
  assessmentType: AssessmentType;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface AssessmentOption {
  value: number;
  label: string;
}

const BARTHEL_OPTIONS: Record<string, AssessmentOption[]> = {
  essen: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  bad: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  koerperpflege: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  ankleiden: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  stuhlkontrolle: [
    { value: 0, label: "0 - Inkontinent" },
    { value: 5, label: "5 - Gelegentlich inkontinent" },
    { value: 10, label: "10 - Kontinent" },
    { value: 15, label: "15 - Vollständig kontinent" },
  ],
  harnkontrolle: [
    { value: 0, label: "0 - Inkontinent" },
    { value: 5, label: "5 - Gelegentlich inkontinent" },
    { value: 10, label: "10 - Kontinent" },
    { value: 15, label: "15 - Vollständig kontinent" },
  ],
  toilette: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  transfer: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  mobilitaet: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
  treppensteigen: [
    { value: 0, label: "0 - Benötigt Hilfe" },
    { value: 5, label: "5 - Benötigt teilweise Hilfe" },
    { value: 10, label: "10 - Selbstständig" },
    { value: 15, label: "15 - Unabhängig" },
  ],
};

const BRADEN_OPTIONS: Record<string, AssessmentOption[]> = {
  sensorik: [
    { value: 1, label: "1 - Eingeschränkt" },
    { value: 2, label: "2 - Deutlich eingeschränkt" },
    { value: 3, label: "3 - Leicht eingeschränkt" },
    { value: 4, label: "4 - Keine Einschränkung" },
  ],
  feuchtigkeit: [
    { value: 1, label: "1 - Dauerhaft feucht" },
    { value: 2, label: "2 - Häufig feucht" },
    { value: 3, label: "3 - Gelegentlich feucht" },
    { value: 4, label: "4 - Trocken" },
  ],
  aktivitaet: [
    { value: 1, label: "1 - Bettruhe" },
    { value: 2, label: "2 - Überwiegend Stuhl" },
    { value: 3, label: "3 - Gelegentlich außer Bett" },
    { value: 4, label: "4 - Häufig außer Bett" },
  ],
  mobilitaet: [
    { value: 1, label: "1 - Vollständig immobil" },
    { value: 2, label: "2 - Stark eingeschränkt" },
    { value: 3, label: "3 - Leicht eingeschränkt" },
    { value: 4, label: "4 - Keine Einschränkung" },
  ],
  ernaehrung: [
    { value: 1, label: "1 - Parenteral" },
    { value: 2, label: "2 - Nahrungssonde" },
    { value: 3, label: "3 - Nimmt die Hälfte" },
    { value: 4, label: "4 - Iss > die Hälfte" },
  ],
  reibung: [
    { value: 1, label: "1 - Problem vorhanden" },
    { value: 2, label: "2 - Mögliches Problem" },
    { value: 3, label: "3 - Kein Problem" },
    { value: 4, label: "4 - Kein Problem" },
  ],
};

export function AssessmentForm({
  patientId,
  assessmentType,
  onSuccess,
  onCancel,
}: AssessmentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scores, setScores] = useState<Record<string, any>>({});
  const [notizen, setNotizen] = useState("");

  const handleScoreChange = (field: string, value: any) => {
    setScores((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/v1/stammdaten/patients/${patientId}/assessments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentType,
          assessmentDatum: new Date().toISOString().split("T")[0],
          scoresDetail: scores,
          notizen: notizen || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || "Failed to save assessment");
      }

      onSuccess?.();
    } catch (error) {
      console.error("Failed to save assessment:", error);
      alert(`Fehler beim Speichern: ${(error as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderScoreField = (field: string, options: AssessmentOption[]) => (
    <div key={field} className="space-y-2">
      <label
        htmlFor={`score-${field}`}
        className="block text-sm font-medium text-gray-700 capitalize"
      >
        {field.replace(/([A-Z])/g, " $1").trim()}
      </label>
      <select
        id={`score-${field}`}
        value={scores[field] || ""}
        onChange={(e) => handleScoreChange(field, Number(e.target.value))}
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        required
      >
        <option value="">Bitte wählen...</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  const renderNRSForm = () => (
    <>
      <div className="space-y-2">
        <label htmlFor="nrs-score" className="block text-sm font-medium text-gray-700">
          Schmerzscore (0-10)
        </label>
        <input
          id="nrs-score"
          type="number"
          min={0}
          max={10}
          value={scores.score || ""}
          onChange={(e) => handleScoreChange("score", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="nrs-lokalisation" className="block text-sm font-medium text-gray-700">
          Lokalisation
        </label>
        <input
          id="nrs-lokalisation"
          type="text"
          value={scores.lokalisation || ""}
          onChange={(e) => handleScoreChange("lokalisation", e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="nrs-charakter" className="block text-sm font-medium text-gray-700">
          Charakter
        </label>
        <input
          id="nrs-charakter"
          type="text"
          value={scores.charakter || ""}
          onChange={(e) => handleScoreChange("charakter", e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
    </>
  );

  const renderSturzrisikoForm = () => (
    <>
      {[
        "sturzInDenLetzten6Monaten",
        "muskelkraftTestPositiv",
        "taeglicherAusdauerlaufTestPositiv",
        "gedoTestPositiv",
      ].map((field) => (
        <div key={field} className="space-y-2">
          <label
            htmlFor={`field-${field}`}
            className="block text-sm font-medium text-gray-700 capitalize"
          >
            {field
              .replace(/([A-Z])/g, " $1")
              .replace(/InDenLetzten6Monaten/, " in den letzten 6 Monaten")
              .replace(/TestPositiv/, " Test positiv")}
          </label>
          <select
            id={`field-${field}`}
            value={scores[field] === undefined ? "" : scores[field] ? "true" : "false"}
            onChange={(e) => handleScoreChange(field, e.target.value === "true")}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            required
          >
            <option value="">Bitte wählen...</option>
            <option value="true">Ja</option>
            <option value="false">Nein</option>
          </select>
        </div>
      ))}
    </>
  );

  const renderBmiForm = () => (
    <>
      <div className="space-y-2">
        <label htmlFor="bmi-groesse" className="block text-sm font-medium text-gray-700">
          Größe (cm)
        </label>
        <input
          id="bmi-groesse"
          type="number"
          min={50}
          max={250}
          value={scores.groesseCm || ""}
          onChange={(e) => handleScoreChange("groesseCm", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="bmi-gewicht" className="block text-sm font-medium text-gray-700">
          Gewicht (kg)
        </label>
        <input
          id="bmi-gewicht"
          type="number"
          min={1}
          max={300}
          step={0.1}
          value={scores.gewichtKg || ""}
          onChange={(e) => handleScoreChange("gewichtKg", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
    </>
  );

  const renderMiniCogForm = () => (
    <>
      <div className="space-y-2">
        <label
          htmlFor="minicog-erinnerungsworte"
          className="block text-sm font-medium text-gray-700"
        >
          Erinnerungsworte (3 Worte)
        </label>
        <input
          id="minicog-erinnerungsworte"
          type="text"
          value={scores.erinnerungsworte?.join(", ") || ""}
          onChange={(e) =>
            handleScoreChange(
              "erinnerungsworte",
              e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            )
          }
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder="z.B. Apfel, Tisch, Auto"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="minicog-uhrzeit" className="block text-sm font-medium text-gray-700">
          Uhrzeitaufgabe (0-2)
        </label>
        <input
          id="minicog-uhrzeit"
          type="number"
          min={0}
          max={2}
          value={scores.uhrzeitAufgabe || ""}
          onChange={(e) => handleScoreChange("uhrzeitAufgabe", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="minicog-ablauf" className="block text-sm font-medium text-gray-700">
          Ablauf (0-2)
        </label>
        <input
          id="minicog-ablauf"
          type="number"
          min={0}
          max={2}
          value={scores.ablauf || ""}
          onChange={(e) => handleScoreChange("ablauf", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="minicog-erinnerung" className="block text-sm font-medium text-gray-700">
          Erinnerung Punkte (0-3)
        </label>
        <input
          id="minicog-erinnerung"
          type="number"
          min={0}
          max={3}
          value={scores.erinnerungPunkte || ""}
          onChange={(e) => handleScoreChange("erinnerungPunkte", Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          required
        />
      </div>
    </>
  );

  const renderContent = () => {
    switch (assessmentType) {
      case "barthel":
        return Object.entries(BARTHEL_OPTIONS).map(([field, options]) =>
          renderScoreField(field, options)
        );
      case "braden":
        return Object.entries(BRADEN_OPTIONS).map(([field, options]) =>
          renderScoreField(field, options)
        );
      case "nrs":
        return renderNRSForm();
      case "sturzrisiko":
        return renderSturzrisikoForm();
      case "bmi":
        return renderBmiForm();
      case "mini-cog":
        return renderMiniCogForm();
      default:
        return null;
    }
  };

  return (
    <Form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-gray-200 p-4">
        <h3 className="mb-4 text-lg font-semibold capitalize">{assessmentType} Assessment</h3>
        {renderContent()}

        <div className="mt-4 space-y-2">
          <label htmlFor="assessment-notizen" className="block text-sm font-medium text-gray-700">
            Notizen (optional)
          </label>
          <textarea
            id="assessment-notizen"
            value={notizen}
            onChange={(e) => setNotizen(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            rows={3}
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 rounded-md bg-[var(--brand-ink)] px-4 py-2 text-white hover:bg-[var(--brand-slate)] disabled:opacity-50"
        >
          {isSubmitting ? "Speichere..." : "Speichern"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-gray-300 px-4 py-2 hover:bg-gray-50"
          >
            Abbrechen
          </button>
        )}
      </div>
    </Form>
  );
}
