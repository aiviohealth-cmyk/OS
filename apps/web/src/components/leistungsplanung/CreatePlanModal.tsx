"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateCarePlan, useSisAssessments } from "@/hooks/useLeistungsplanung";
import { apiClient } from "@/lib/api/client";
import type { HkpVerordnung } from "@/components/molecules/HkpVerordnungenSection";
import type { VertragSummary } from "@/lib/api/leistungsplanung";

interface CreatePlanModalProps {
  patientId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type PlanSource = "sis" | "hkp_verordnung" | "pflegevertrag" | "kostenvoranschlag" | "manuell";

interface HkpVerordnungOption {
  id: string;
  label: string;
  date: string;
}

interface PflegevertragOption {
  id: string;
  contractNumber: string;
  label: string;
  date: string;
  validFrom: string;
}

export function CreatePlanModal({ patientId, isOpen, onClose, onSuccess }: CreatePlanModalProps) {
  const [planSource, setPlanSource] = useState<PlanSource>("sis");
  const [sisId, setSisId] = useState("");
  const [hkpVerordnungId, setHkpVerordnungId] = useState("");
  const [pflegevertragId, setPflegevertragId] = useState("");
  const [kostenvoranschlagId, setKostenvoranschlagId] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [manualReason, setManualReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createMutation = useCreateCarePlan(patientId);
  const { data: sisAssessments = [], isLoading: sisLoading } = useSisAssessments(patientId);
  const [hkpVerordnungen, setHkpVerordnungen] = useState<HkpVerordnungOption[]>([]);
  const [pflegevertraege, setPflegevertraege] = useState<PflegevertragOption[]>([]);
  const [kostenvoranschlaege, setKostenvoranschlaege] = useState<HkpVerordnungOption[]>([]);
  const [hkpLoading, setHkpLoading] = useState(false);
  const [vertraegeLoading, setVertraegeLoading] = useState(false);
  const [kvLoading, setKvLoading] = useState(false);

  useState(() => {
    if (isOpen) {
      fetchHkpVerordnungen();
      fetchPflegevertraege();
      fetchKostenvoranschlaege();
    }
  });

  const fetchHkpVerordnungen = async () => {
    setHkpLoading(true);
    try {
      const result = await apiClient.get<{ data: HkpVerordnung[] }>(
        `/api/v1/stammdaten/patients/${patientId}/hkp-verordnungen`
      );
      setHkpVerordnungen(
        (result.data || []).map((v) => ({
          id: v.id,
          label: `${v.leistungsart} (${new Date(v.verordnungsdatum).toLocaleDateString("de-DE")})`,
          date: v.verordnungsdatum,
        }))
      );
    } catch {
      setHkpVerordnungen([]);
    } finally {
      setHkpLoading(false);
    }
  };

  const fetchPflegevertraege = async () => {
    setVertraegeLoading(true);
    try {
      const result = await apiClient.get<{ data: VertragSummary[] }>(
        `/api/v1/kv/patients/${patientId}/vertraege-summary`
      );
      setPflegevertraege(
        (result.data || []).map((v) => ({
          id: v.id,
          contractNumber: v.contractNumber,
          label: `${v.contractNumber} (${new Date(v.validFrom).toLocaleDateString("de-DE")})`,
          date: v.validFrom,
          validFrom: v.validFrom,
        }))
      );
    } catch {
      setPflegevertraege([]);
    } finally {
      setVertraegeLoading(false);
    }
  };

  const fetchKostenvoranschlaege = async () => {
    setKvLoading(true);
    try {
      const result = await apiClient.get<{ data: VertragSummary[] }>(
        `/api/v1/kv/patients/${patientId}/vertraege-summary`
      );
      setKostenvoranschlaege(
        (result.data || []).map((v) => ({
          id: v.id,
          label: `${v.contractNumber} (${new Date(v.validFrom).toLocaleDateString("de-DE")})`,
          date: v.validFrom,
        }))
      );
    } catch {
      setKostenvoranschlaege([]);
    } finally {
      setKvLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validFrom) {
      setError("Bitte wählen Sie ein Gültigkeitsdatum");
      return;
    }

    if (planSource === "sis" && !sisId) {
      setError("Bitte wählen Sie ein SIS-Assessment aus");
      return;
    }

    if (planSource === "hkp_verordnung" && !hkpVerordnungId) {
      setError("Bitte wählen Sie eine HKP-Verordnung aus");
      return;
    }

    if (planSource === "pflegevertrag" && !pflegevertragId) {
      setError("Bitte wählen Sie einen Pflegevertrag aus");
      return;
    }

    if (planSource === "kostenvoranschlag" && !kostenvoranschlagId) {
      setError("Bitte wählen Sie einen Kostenvoranschlag aus");
      return;
    }

    if (planSource === "manuell" && !manualReason.trim()) {
      setError("Bitte geben Sie eine Begründung an");
      return;
    }

    setIsSubmitting(true);

    try {
      await createMutation.mutateAsync({
        sisId: sisId || undefined,
        hkpVerordnungId: hkpVerordnungId || undefined,
        pflegevertragId: pflegevertragId || undefined,
        kostenvoranschlagId: kostenvoranschlagId || undefined,
        planSource,
        validFrom,
        validTo: validTo || undefined,
        manualReason: manualReason || undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes("422") || err.message.includes("APPROVED_PLAN_EXISTS")) {
          setError("Es existiert bereits ein aktiver Plan");
        } else {
          setError(err.message);
        }
      } else {
        setError("Fehler beim Erstellen des Plans");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Neuen Leistungsplan erstellen</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="planSource" className="block text-sm font-medium text-gray-700 mb-1">
              Plan-Quelle
            </label>
            <select
              id="planSource"
              value={planSource}
              onChange={(e) => setPlanSource(e.target.value as PlanSource)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="sis">SIS-Assessment</option>
              <option value="hkp_verordnung">HKP-Verordnung (§37 SGB V)</option>
              <option value="pflegevertrag">Pflegevertrag</option>
              <option value="kostenvoranschlag">Kostenvoranschlag</option>
              <option value="manuell">Manuell</option>
            </select>
          </div>

          {planSource === "sis" && (
            <div>
              <label htmlFor="sisId" className="block text-sm font-medium text-gray-700 mb-1">
                SIS-Assessment
              </label>
              <select
                id="sisId"
                value={sisId}
                onChange={(e) => setSisId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Bitte wählen...</option>
                {sisLoading ? (
                  <option disabled>Wird geladen...</option>
                ) : sisAssessments.length === 0 ? (
                  <option disabled>Keine SIS-Assessments vorhanden</option>
                ) : (
                  sisAssessments.map((sis) => (
                    <option key={sis.id} value={sis.id}>
                      {sis.label} (
                      {sis.date ? new Date(sis.date).toLocaleDateString("de-DE") : sis.id})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {planSource === "hkp_verordnung" && (
            <div>
              <label
                htmlFor="hkpVerordnungId"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                HKP-Verordnung
              </label>
              <select
                id="hkpVerordnungId"
                value={hkpVerordnungId}
                onChange={(e) => setHkpVerordnungId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Bitte wählen...</option>
                {hkpLoading ? (
                  <option disabled>Wird geladen...</option>
                ) : hkpVerordnungen.length === 0 ? (
                  <option disabled>Keine HKP-Verordnungen vorhanden</option>
                ) : (
                  hkpVerordnungen.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {planSource === "pflegevertrag" && (
            <div>
              <label
                htmlFor="pflegevertragId"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Pflegevertrag
              </label>
              <select
                id="pflegevertragId"
                value={pflegevertragId}
                onChange={(e) => setPflegevertragId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Bitte wählen...</option>
                {vertraegeLoading ? (
                  <option disabled>Wird geladen...</option>
                ) : pflegevertraege.length === 0 ? (
                  <option disabled>Keine Pflegeverträge vorhanden</option>
                ) : (
                  pflegevertraege.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {planSource === "kostenvoranschlag" && (
            <div>
              <label
                htmlFor="kostenvoranschlagId"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Kostenvoranschlag
              </label>
              <select
                id="kostenvoranschlagId"
                value={kostenvoranschlagId}
                onChange={(e) => setKostenvoranschlagId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Bitte wählen...</option>
                {kvLoading ? (
                  <option disabled>Wird geladen...</option>
                ) : kostenvoranschlaege.length === 0 ? (
                  <option disabled>Keine Kostenvoranschläge vorhanden</option>
                ) : (
                  kostenvoranschlaege.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {planSource === "manuell" && (
            <div>
              <label
                htmlFor="manualReason"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Begründung
              </label>
              <textarea
                id="manualReason"
                value={manualReason}
                onChange={(e) => setManualReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={3}
                placeholder="Warum wird der Plan manuell erstellt?"
              />
            </div>
          )}

          <div>
            <label htmlFor="validFrom" className="block text-sm font-medium text-gray-700 mb-1">
              Gültig ab
            </label>
            <input
              type="date"
              id="validFrom"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="validTo" className="block text-sm font-medium text-gray-700 mb-1">
              Gültig bis (optional)
            </label>
            <input
              type="date"
              id="validTo"
              value={validTo}
              onChange={(e) => setValidTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              disabled={isSubmitting}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-lg transition-colors font-medium text-sm disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Erstelle..." : "+ Plan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
