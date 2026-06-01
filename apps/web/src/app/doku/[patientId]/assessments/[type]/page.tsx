"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toaster";
import { CheckCircle, Clipboard } from "lucide-react";
import { ConfirmModal } from "@/components/organisms/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { Checkbox } from "@/components/ui/Checkbox";

// Define form types based on assessment type
interface BarthelFormData {
  mobility: number;
  transfer: number;
  grooming: number;
  toiletUse: number;
  feeding: number;
  bowelControl: boolean;
  bladderControl: boolean;
  dressing: number;
  stairs: number;
  bathing: number;
  notes?: string;
}

interface BradenFormData {
  sensoryPerception: "1" | "2" | "3" | "4";
  moisture: "1" | "2" | "3" | "4";
  activity: "1" | "2" | "3" | "4";
  mobility: "1" | "2" | "3" | "4";
  nutrition: "1" | "2" | "3" | "4";
  frictionShear: "1" | "2" | "3";
  notes?: string;
}

interface NRSFormData {
  painScore: number;
  location?: string;
  duration?: string;
  notes?: string;
}

interface FallRiskFormData {
  historyOfFalls: boolean;
  secondaryDiagnosis: boolean;
  ambulatoryAid: "0" | "1" | "2" | "3";
  gait: "0" | "1" | "2";
  mentalStatus: "0" | "1" | "2";
  ivMeds: boolean;
  totalScore: number;
  riskLevel: "low" | "moderate" | "high";
  notes?: string;
}

interface BMIFormData {
  height: number;
  weight: number;
  bmi: number;
  category: "underweight" | "normal" | "overweight" | "obese";
  notes?: string;
}

interface MiniCogFormData {
  wordRecall: number; // 0-3
  clockDrawing: "normal" | "abnormal";
  totalScore: number;
  cognitiveImpairment: boolean;
  notes?: string;
}

// Form components
function BarthelForm({ onSubmit }: { onSubmit: (data: BarthelFormData) => void }) {
  const [formData, setFormData] = useState<BarthelFormData>({
    mobility: 0,
    transfer: 0,
    grooming: 0,
    toiletUse: 0,
    feeding: 0,
    bowelControl: false,
    bladderControl: false,
    dressing: 0,
    stairs: 0,
    bathing: 0,
  });

  const calculateScore = () => {
    return (
      formData.mobility +
      formData.transfer +
      formData.grooming +
      formData.toiletUse +
      formData.feeding +
      (formData.bowelControl ? 10 : 0) +
      (formData.bladderControl ? 10 : 0) +
      formData.dressing +
      formData.stairs +
      formData.bathing
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label htmlFor="mobility" className="block text-sm font-medium text-gray-700 mb-2">
              Mobilität
            </label>
            <select
              id="mobility"
              value={formData.mobility}
              onChange={(e) => setFormData({ ...formData, mobility: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Hilfe beim Gehen (5)</option>
              <option value={10}>Mit Gehstütze/Stock (10)</option>
              <option value={15}>Selbstständig (15)</option>
            </select>
          </div>
          <div>
            <label htmlFor="transfer" className="block text-sm font-medium text-gray-700 mb-2">
              Transfer
            </label>
            <select
              id="transfer"
              value={formData.transfer}
              onChange={(e) => setFormData({ ...formData, transfer: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Große Hilfe (5)</option>
              <option value={10}>Kleine Hilfe (10)</option>
              <option value={15}>Selbstständig (15)</option>
            </select>
          </div>
          <div>
            <label htmlFor="grooming" className="block text-sm font-medium text-gray-700 mb-2">
              Körperpflege
            </label>
            <select
              id="grooming"
              value={formData.grooming}
              onChange={(e) => setFormData({ ...formData, grooming: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Selbstständig (5)</option>
            </select>
          </div>
          <div>
            <label htmlFor="toilet-use" className="block text-sm font-medium text-gray-700 mb-2">
              Toilettenbenutzung
            </label>
            <select
              id="toilet-use"
              value={formData.toiletUse}
              onChange={(e) => setFormData({ ...formData, toiletUse: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Hilfe beim An-/Ausziehen (5)</option>
              <option value={10}>Selbstständig (10)</option>
            </select>
          </div>
          <div>
            <label htmlFor="feeding" className="block text-sm font-medium text-gray-700 mb-2">
              Essen
            </label>
            <select
              id="feeding"
              value={formData.feeding}
              onChange={(e) => setFormData({ ...formData, feeding: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Hilfe beim Zurechtmachen (5)</option>
              <option value={10}>Selbstständig (10)</option>
            </select>
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center">
            <Checkbox
              id="bowel-control"
              checked={formData.bowelControl}
              onCheckedChange={(checked) => setFormData({ ...formData, bowelControl: checked })}
            />
            <label htmlFor="bowel-control" className="ml-2 block text-sm text-gray-700">
              Stuhlgang kontrolliert
            </label>
          </div>
          <div className="flex items-center">
            <Checkbox
              id="bladder-control"
              checked={formData.bladderControl}
              onCheckedChange={(checked) => setFormData({ ...formData, bladderControl: checked })}
            />
            <label htmlFor="bladder-control" className="ml-2 block text-sm text-gray-700">
              Harnkontrolle
            </label>
          </div>
          <div>
            <label htmlFor="dressing" className="block text-sm font-medium text-gray-700 mb-2">
              An- und Auskleiden
            </label>
            <select
              id="dressing"
              value={formData.dressing}
              onChange={(e) => setFormData({ ...formData, dressing: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Hilfe beim An-/Ausziehen (5)</option>
              <option value={10}>Selbstständig (10)</option>
            </select>
          </div>
          <div>
            <label htmlFor="stairs" className="block text-sm font-medium text-gray-700 mb-2">
              Treppensteigen
            </label>
            <select
              id="stairs"
              value={formData.stairs}
              onChange={(e) => setFormData({ ...formData, stairs: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Hilfe (5)</option>
              <option value={10}>Selbstständig (10)</option>
            </select>
          </div>
          <div>
            <label htmlFor="bathing" className="block text-sm font-medium text-gray-700 mb-2">
              Baden
            </label>
            <select
              id="bathing"
              value={formData.bathing}
              onChange={(e) => setFormData({ ...formData, bathing: Number(e.target.value) })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value={0}>Unfähig (0)</option>
              <option value={5}>Selbstständig (5)</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <p className="text-sm text-gray-500 mr-4">
          Gesamtpunktzahl: <span className="font-semibold">{calculateScore()}</span>
        </p>
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

function BradenForm({ onSubmit }: { onSubmit: (data: BradenFormData) => void }) {
  const [formData, setFormData] = useState<BradenFormData>({
    sensoryPerception: "4",
    moisture: "4",
    activity: "4",
    mobility: "4",
    nutrition: "4",
    frictionShear: "3",
  });

  const calculateScore = () => {
    return (
      Number(formData.sensoryPerception) +
      Number(formData.moisture) +
      Number(formData.activity) +
      Number(formData.mobility) +
      Number(formData.nutrition) +
      Number(formData.frictionShear)
    );
  };

  const getRiskLevel = () => {
    const score = calculateScore();
    if (score <= 9) return "sehr hoch";
    if (score <= 12) return "hoch";
    if (score <= 14) return "mittel";
    return "niedrig";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label
              htmlFor="sensory-perception"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Sensorische Wahrnehmung
            </label>
            <select
              id="sensory-perception"
              value={formData.sensoryPerception}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  sensoryPerception: e.target.value as "1" | "2" | "3" | "4",
                })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Vollständig eingeschränkt (1)</option>
              <option value="2">Schwer eingeschränkt (2)</option>
              <option value="3">Leicht eingeschränkt (3)</option>
              <option value="4">Keine Einschränkung (4)</option>
            </select>
          </div>
          <div>
            <label htmlFor="moisture" className="block text-sm font-medium text-gray-700 mb-2">
              Feuchtigkeit
            </label>
            <select
              id="moisture"
              value={formData.moisture}
              onChange={(e) =>
                setFormData({ ...formData, moisture: e.target.value as "1" | "2" | "3" | "4" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Ständig feucht (1)</option>
              <option value="2">Oft feucht (2)</option>
              <option value="3">Gelegentlich feucht (3)</option>
              <option value="4">Selten feucht (4)</option>
            </select>
          </div>
          <div>
            <label htmlFor="activity" className="block text-sm font-medium text-gray-700 mb-2">
              Aktivität
            </label>
            <select
              id="activity"
              value={formData.activity}
              onChange={(e) =>
                setFormData({ ...formData, activity: e.target.value as "1" | "2" | "3" | "4" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Bettlägerig (1)</option>
              <option value="2">Stuhlgebunden (2)</option>
              <option value="3">Gelegentlich aufstehen (3)</option>
              <option value="4">Häufig aufstehen (4)</option>
            </select>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label
              htmlFor="mobility-braden"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Mobilität
            </label>
            <select
              id="mobility-braden"
              value={formData.mobility}
              onChange={(e) =>
                setFormData({ ...formData, mobility: e.target.value as "1" | "2" | "3" | "4" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Vollständig eingeschränkt (1)</option>
              <option value="2">Sehr eingeschränkt (2)</option>
              <option value="3">Leicht eingeschränkt (3)</option>
              <option value="4">Keine Einschränkung (4)</option>
            </select>
          </div>
          <div>
            <label htmlFor="nutrition" className="block text-sm font-medium text-gray-700 mb-2">
              Ernährung
            </label>
            <select
              id="nutrition"
              value={formData.nutrition}
              onChange={(e) =>
                setFormData({ ...formData, nutrition: e.target.value as "1" | "2" | "3" | "4" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Sehr unzureichend (1)</option>
              <option value="2">Unzureichend (2)</option>
              <option value="3">Adequat (3)</option>
              <option value="4">Exzellent (4)</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="friction-shear"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Reibung und Scherung
            </label>
            <select
              id="friction-shear"
              value={formData.frictionShear}
              onChange={(e) =>
                setFormData({ ...formData, frictionShear: e.target.value as "1" | "2" | "3" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="1">Problem (1)</option>
              <option value="2">Potentielles Problem (2)</option>
              <option value="3">Kein Problem (3)</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <div className="bg-[var(--brand-mist)] p-4 rounded-md mb-4">
          <p className="text-sm text-[var(--brand-slate)]">
            <strong>Gesamtpunktzahl:</strong> {calculateScore()} -<strong>Risikostufe:</strong>{" "}
            {getRiskLevel()}
          </p>
        </div>

        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

function NRSForm({ onSubmit }: { onSubmit: (data: NRSFormData) => void }) {
  const [formData, setFormData] = useState<NRSFormData>({
    painScore: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <p className="block text-sm font-medium text-gray-700 mb-3">Schmerzintensität (0-10)</p>
        <div className="grid grid-cols-11 gap-2 mb-4">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
            <button
              key={score}
              type="button"
              onClick={() => setFormData({ ...formData, painScore: score })}
              className={`h-12 rounded-md font-medium transition-colors ${
                formData.painScore === score
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {score}
            </button>
          ))}
        </div>
        <div className="text-sm text-gray-500">
          0 = Keine Schmerzen, 10 = Schlimmste vorstellbare Schmerzen
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
            Schmerzlokalisation
          </label>
          <input
            type="text"
            id="location"
            value={formData.location || ""}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            placeholder="z.B. Rücken, Bein..."
          />
        </div>
        <div>
          <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
            Schmerzdauer
          </label>
          <input
            type="text"
            id="duration"
            value={formData.duration || ""}
            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            placeholder="z.B. seit 3 Tagen..."
          />
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

function FallRiskForm({ onSubmit }: { onSubmit: (data: FallRiskFormData) => void }) {
  const [formData, setFormData] = useState<FallRiskFormData>({
    historyOfFalls: false,
    secondaryDiagnosis: false,
    ambulatoryAid: "0",
    gait: "0",
    mentalStatus: "0",
    ivMeds: false,
    totalScore: 0,
    riskLevel: "low",
  });

  const calculateScore = () => {
    return (
      (formData.historyOfFalls ? 1 : 0) +
      (formData.secondaryDiagnosis ? 1 : 0) +
      Number(formData.ambulatoryAid) +
      Number(formData.gait) +
      Number(formData.mentalStatus) +
      (formData.ivMeds ? 1 : 0)
    );
  };

  const getRiskLevel = () => {
    const score = calculateScore();
    if (score >= 5) return "high";
    if (score >= 3) return "moderate";
    return "low";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const score = calculateScore();
    const riskLevel = getRiskLevel();
    onSubmit({ ...formData, totalScore: score, riskLevel });
  };

  useEffect(() => {
    const score =
      (formData.historyOfFalls ? 1 : 0) +
      (formData.secondaryDiagnosis ? 1 : 0) +
      Number(formData.ambulatoryAid) +
      Number(formData.gait) +
      Number(formData.mentalStatus) +
      (formData.ivMeds ? 1 : 0);
    const riskLevel: "low" | "moderate" | "high" =
      score >= 5 ? "high" : score >= 3 ? "moderate" : "low";
    setFormData((prev) => ({ ...prev, totalScore: score, riskLevel }));
  }, [
    formData.historyOfFalls,
    formData.secondaryDiagnosis,
    formData.ambulatoryAid,
    formData.gait,
    formData.mentalStatus,
    formData.ivMeds,
  ]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center">
            <Checkbox
              id="history-of-falls"
              checked={formData.historyOfFalls}
              onCheckedChange={(checked) => setFormData({ ...formData, historyOfFalls: checked })}
            />
            <label htmlFor="history-of-falls" className="ml-2 block text-sm text-gray-700">
              Geschichte von Stürzen
            </label>
          </div>
          <div className="flex items-center">
            <Checkbox
              id="secondary-diagnosis"
              checked={formData.secondaryDiagnosis}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, secondaryDiagnosis: checked })
              }
            />
            <label htmlFor="secondary-diagnosis" className="ml-2 block text-sm text-gray-700">
              Sekundäre Diagnose
            </label>
          </div>
          <div>
            <label
              htmlFor="ambulatory-aid"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Gehhilfe
            </label>
            <select
              id="ambulatory-aid"
              value={formData.ambulatoryAid}
              onChange={(e) =>
                setFormData({ ...formData, ambulatoryAid: e.target.value as "0" | "1" | "2" | "3" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="0">Keine (0)</option>
              <option value="1">Stock (1)</option>
              <option value="2">Rollator (2)</option>
              <option value="3">Rollstuhl (3)</option>
            </select>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="gait" className="block text-sm font-medium text-gray-700 mb-2">
              Gangbild
            </label>
            <select
              id="gait"
              value={formData.gait}
              onChange={(e) =>
                setFormData({ ...formData, gait: e.target.value as "0" | "1" | "2" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="0">Normal (0)</option>
              <option value="1">Unsicher (1)</option>
              <option value="2">Instabil (2)</option>
            </select>
          </div>
          <div>
            <label htmlFor="mental-status" className="block text-sm font-medium text-gray-700 mb-2">
              Geistige Verfassung
            </label>
            <select
              id="mental-status"
              value={formData.mentalStatus}
              onChange={(e) =>
                setFormData({ ...formData, mentalStatus: e.target.value as "0" | "1" | "2" })
              }
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            >
              <option value="0">Orientiert (0)</option>
              <option value="1">Verwirrt (1)</option>
              <option value="2">Desorientiert (2)</option>
            </select>
          </div>
          <div className="flex items-center">
            <Checkbox
              id="iv-meds"
              checked={formData.ivMeds}
              onCheckedChange={(checked) => setFormData({ ...formData, ivMeds: checked })}
            />
            <label htmlFor="iv-meds" className="ml-2 block text-sm text-gray-700">
              Infusionen/IV-Medikamente
            </label>
          </div>
        </div>
      </div>

      <div>
        <div
          className={`p-4 rounded-md mb-4 ${
            getRiskLevel() === "low"
              ? "bg-green-50 text-green-800"
              : getRiskLevel() === "moderate"
                ? "bg-yellow-50 text-yellow-800"
                : "bg-red-50 text-red-800"
          }`}
        >
          <p className="text-sm">
            <strong>Gesamtpunktzahl:</strong> {calculateScore()} -<strong>Risikostufe:</strong>{" "}
            {getRiskLevel().toUpperCase()}
          </p>
        </div>

        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

function BMIForm({ onSubmit }: { onSubmit: (data: BMIFormData) => void }) {
  const [formData, setFormData] = useState<BMIFormData>({
    height: 0,
    weight: 0,
    bmi: 0,
    category: "normal",
  });

  const calculateBMI = () => {
    if (formData.height > 0) {
      const heightInMeters = formData.height / 100;
      const bmi = formData.weight / (heightInMeters * heightInMeters);
      const roundedBMI = Math.round(bmi * 10) / 10;

      let category: "underweight" | "normal" | "overweight" | "obese" = "normal";
      if (roundedBMI < 18.5) category = "underweight";
      else if (roundedBMI < 25) category = "normal";
      else if (roundedBMI < 30) category = "overweight";
      else category = "obese";

      return { bmi: roundedBMI, category };
    }
    return { bmi: 0, category: "normal" as const };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { bmi, category } = calculateBMI();
    onSubmit({ ...formData, bmi, category });
  };

  useEffect(() => {
    if (formData.height > 0) {
      const heightInMeters = formData.height / 100;
      const bmiVal = Math.round((formData.weight / (heightInMeters * heightInMeters)) * 10) / 10;
      let category: "underweight" | "normal" | "overweight" | "obese" = "normal";
      if (bmiVal < 18.5) category = "underweight";
      else if (bmiVal < 25) category = "normal";
      else if (bmiVal < 30) category = "overweight";
      else category = "obese";
      setFormData((prev) => ({ ...prev, bmi: bmiVal, category }));
    }
  }, [formData.height, formData.weight]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="height" className="block text-sm font-medium text-gray-700 mb-2">
            Körpergröße (cm)
          </label>
          <input
            type="number"
            id="height"
            value={formData.height || ""}
            onChange={(e) => setFormData({ ...formData, height: Number(e.target.value) })}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            placeholder="170"
            min="50"
            max="250"
          />
        </div>
        <div>
          <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-2">
            Körpergewicht (kg)
          </label>
          <input
            type="number"
            id="weight"
            value={formData.weight || ""}
            onChange={(e) => setFormData({ ...formData, weight: Number(e.target.value) })}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
            placeholder="70"
            min="20"
            max="300"
          />
        </div>
      </div>

      {formData.bmi > 0 && (
        <div className="bg-[var(--brand-mist)] p-4 rounded-md">
          <p className="text-sm text-[var(--brand-slate)]">
            <strong>BMI:</strong> {formData.bmi} — <strong>Kategorie:</strong>{" "}
            {formData.category === "underweight"
              ? "Untergewicht"
              : formData.category === "normal"
                ? "Normalgewicht"
                : formData.category === "overweight"
                  ? "Übergewicht"
                  : "Adipositas"}
          </p>
        </div>
      )}

      <div>
        <label htmlFor="bmi-notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="bmi-notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

function MiniCogForm({ onSubmit }: { onSubmit: (data: MiniCogFormData) => void }) {
  const [formData, setFormData] = useState<MiniCogFormData>({
    wordRecall: 0,
    clockDrawing: "normal",
    totalScore: 0,
    cognitiveImpairment: false,
  });

  const calculateScore = () => formData.wordRecall + (formData.clockDrawing === "normal" ? 2 : 0);
  const hasCognitiveImpairment = () => calculateScore() <= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalScore = calculateScore();
    const cognitiveImpairment = hasCognitiveImpairment();
    onSubmit({ ...formData, totalScore, cognitiveImpairment });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="word-recall" className="block text-sm font-medium text-gray-700 mb-2">
          Wörter erinnert (0-3)
        </label>
        <select
          id="word-recall"
          value={formData.wordRecall}
          onChange={(e) => setFormData({ ...formData, wordRecall: Number(e.target.value) })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
        >
          <option value={0}>0 Wörter</option>
          <option value={1}>1 Wort</option>
          <option value={2}>2 Wörter</option>
          <option value={3}>3 Wörter</option>
        </select>
      </div>

      <div>
        <label htmlFor="clock-drawing" className="block text-sm font-medium text-gray-700 mb-2">
          Uhrenzeichnung
        </label>
        <select
          id="clock-drawing"
          value={formData.clockDrawing}
          onChange={(e) =>
            setFormData({ ...formData, clockDrawing: e.target.value as "normal" | "abnormal" })
          }
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
        >
          <option value="normal">Normal (+2 Punkte)</option>
          <option value="abnormal">Auffällig (+0 Punkte)</option>
        </select>
      </div>

      <div
        className={`p-4 rounded-md ${hasCognitiveImpairment() ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
      >
        <p className="text-sm">
          <strong>Gesamtpunktzahl:</strong> {calculateScore()} / 5 —{" "}
          <strong>
            {hasCognitiveImpairment() ? "Kognitives Defizit möglich" : "Kein Defizit"}
          </strong>
        </p>
      </div>

      <div>
        <label htmlFor="mini-cog-notes" className="block text-sm font-medium text-gray-700 mb-2">
          Anmerkungen
        </label>
        <textarea
          id="mini-cog-notes"
          rows={3}
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          placeholder="Weitere Beobachtungen..."
        />
      </div>

      <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t">
        <button
          type="submit"
          className="inline-flex justify-center rounded-md border border-transparent bg-[var(--brand-ink)] py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}

const ASSESSMENT_LABELS: Record<string, string> = {
  barthel: "Barthel-Index",
  braden: "Braden-Skala",
  nrs: "NRS Schmerzskala",
  fallrisk: "Sturzrisiko (Morse)",
  bmi: "BMI-Erfassung",
  minicog: "Mini-Cog",
};

export default function AssessmentPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const patientId = params.patientId as string;
  const type = params.type as string;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (data: unknown) => {
    setSaving(true);
    try {
      await apiClient.post(`/api/v1/stammdaten/patients/${patientId}/assessments`, {
        type,
        data,
      });
      setSaved(true);
      toast.success("Assessment gespeichert");
      setTimeout(() => router.push(`/doku/${patientId}`), 1500);
    } catch (_err) {
      toast.error("Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  };

  const label = ASSESSMENT_LABELS[type] ?? type;

  if (saved) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState
          icon={CheckCircle}
          title="Gespeichert"
          description="Assessment wurde erfolgreich gespeichert."
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto py-6 px-4">
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            ← Zurück
          </button>
          <h1 className="text-xl font-semibold text-gray-900">{label}</h1>
        </div>

        {saving && (
          <div className="mb-4 p-3 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded-md text-sm">
            Wird gespeichert…
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          {type === "barthel" && <BarthelForm onSubmit={handleSubmit} />}
          {type === "braden" && <BradenForm onSubmit={handleSubmit} />}
          {type === "nrs" && <NRSForm onSubmit={handleSubmit} />}
          {type === "fallrisk" && <FallRiskForm onSubmit={handleSubmit} />}
          {type === "bmi" && <BMIForm onSubmit={handleSubmit} />}
          {type === "minicog" && <MiniCogForm onSubmit={handleSubmit} />}
          {!["barthel", "braden", "nrs", "fallrisk", "bmi", "minicog"].includes(type) && (
            <div className="p-6">
              <EmptyState
                icon={Clipboard}
                title="Unbekanntes Assessment"
                description={`Assessment-Typ "${type}" wird nicht unterstützt.`}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
