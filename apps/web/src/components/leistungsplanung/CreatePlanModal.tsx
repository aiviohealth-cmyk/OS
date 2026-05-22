"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateCarePlan, useSisAssessments } from "@/hooks/useLeistungsplanung";

interface CreatePlanModalProps {
  patientId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreatePlanModal({ patientId, isOpen, onClose, onSuccess }: CreatePlanModalProps) {
  const [sisId, setSisId] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createMutation = useCreateCarePlan(patientId);
  const { data: sisAssessments = [], isLoading: sisLoading } = useSisAssessments(patientId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!sisId) {
      setError("Bitte wählen Sie ein SIS-Assessment aus");
      return;
    }

    if (!validFrom) {
      setError("Bitte wählen Sie ein Gültigkeitsdatum");
      return;
    }

    setIsSubmitting(true);

    try {
      await createMutation.mutateAsync({
        sisId,
        validFrom,
        validTo: validTo || undefined,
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
            <label htmlFor="sisId" className="block text-sm font-medium text-gray-700 mb-1">
              SIS-Assessment
            </label>
            <select
              id="sisId"
              value={sisId}
              onChange={(e) => setSisId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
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
              required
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
              {isSubmitting ? "Erstelle..." : "Plan erstellen"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
