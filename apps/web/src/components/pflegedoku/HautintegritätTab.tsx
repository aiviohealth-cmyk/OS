"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toaster";
import { Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { FotoGalerie } from "./FotoGalerie";
import { FotoUpload } from "./FotoUpload";

interface SkinAssessment {
  id: string;
  client_id: string;
  assessment_date: string;
  skin_condition: "intact" | "impaired" | "at_risk";
  decubitus_present: boolean;
  braden_score?: number;
  prevention_measures: string[];
  notes?: string;
  assessor_id: string;
  created_at: string;
}

interface PreventionMeasure {
  id: string;
  label: string;
  category: string;
}

export function HautintegritätTab({ patientId }: { patientId: string }) {
  const [assessments, setAssessments] = useState<SkinAssessment[]>([]);
  const [preventionMeasures, setPreventionMeasures] = useState<PreventionMeasure[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const toast = useToast();

  const [form, setForm] = useState({
    skin_condition: "intact" as SkinAssessment["skin_condition"],
    decubitus_present: false,
    braden_score: "" as string | number,
    prevention_measures: [] as string[],
    notes: "",
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetch functions only depend on patientId
  useEffect(() => {
    fetchAssessments();
    fetchPreventionMeasures();
  }, [patientId]);

  const fetchAssessments = async () => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/skin-integrity`);
      if (response.ok) {
        const data = await response.json();
        setAssessments(data);
      }
    } catch (error) {
      console.error("Failed to fetch assessments:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPreventionMeasures = async () => {
    try {
      const response = await fetch("/api/v1/catalog/prevention-measures");
      if (response.ok) {
        const data = await response.json();
        setPreventionMeasures(data);
      }
    } catch (error) {
      console.error("Failed to fetch prevention measures:", error);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/skin-integrity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skin_condition: form.skin_condition,
          decubitus_present: form.decubitus_present,
          braden_score: form.braden_score
            ? Number.parseInt(form.braden_score.toString(), 10)
            : undefined,
          prevention_measures: form.prevention_measures,
          notes: form.notes,
        }),
      });

      if (response.ok) {
        toast.success("Hautintegritäts-Assessment wurde gespeichert");
        setForm({
          skin_condition: "intact",
          decubitus_present: false,
          braden_score: "",
          prevention_measures: [],
          notes: "",
        });
        fetchAssessments();
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      toast.error("Speichern nicht möglich");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-gray-200 bg-white shrink-0 mb-4">
        <h2 className="text-lg font-semibold">Hautintegrität & Dekubitus</h2>
        <div className="flex items-center gap-2 pr-4">
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            Foto hochladen
          </button>
        </div>
      </div>

      {showUpload && (
        <FotoUpload
          patientId={patientId}
          onComplete={() => {
            setShowUpload(false);
          }}
          onClose={() => setShowUpload(false)}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-[var(--brand-mist)] p-4 rounded-lg">
            <h3 className="text-sm font-semibold text-[var(--brand-ink)] mb-3">
              Pflichtfeld: Hautinspektion
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="haut-skin-condition"
                  className="block text-sm font-medium text-gray-700"
                >
                  Hautzustand
                </label>
                <select
                  id="haut-skin-condition"
                  value={form.skin_condition}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      skin_condition: e.target.value as SkinAssessment["skin_condition"],
                    })
                  }
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  required
                >
                  <option value="intact">Intakt</option>
                  <option value="impaired">Beeinträchtigt</option>
                  <option value="at_risk">Gefährdet</option>
                </select>
              </div>

              <div>
                <label htmlFor="haut-decubitus" className="block text-sm font-medium text-gray-700">
                  Dekubitus vorhanden
                </label>
                <select
                  id="haut-decubitus"
                  value={form.decubitus_present ? "true" : "false"}
                  onChange={(e) =>
                    setForm({ ...form, decubitus_present: e.target.value === "true" })
                  }
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                >
                  <option value="false">Nein</option>
                  <option value="true">Ja</option>
                </select>
              </div>

              <div>
                <label htmlFor="haut-braden" className="block text-sm font-medium text-gray-700">
                  Braden-Score (optional)
                </label>
                <input
                  id="haut-braden"
                  type="number"
                  min="6"
                  max="23"
                  value={form.braden_score}
                  onChange={(e) => setForm({ ...form, braden_score: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  placeholder="6-23"
                />
                <p className="text-xs text-gray-500 mt-1">≤16: Dekubitus-Gefahr</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Präventionsmaßnahmen</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {preventionMeasures.map((measure) => (
                <label key={measure.id} className="inline-flex items-center space-x-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.prevention_measures.includes(measure.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setForm({
                          ...form,
                          prevention_measures: [...form.prevention_measures, measure.id],
                        });
                      } else {
                        setForm({
                          ...form,
                          prevention_measures: form.prevention_measures.filter(
                            (id) => id !== measure.id
                          ),
                        });
                      }
                    }}
                    className="rounded border-gray-300 text-[var(--brand-ink)] focus:ring-[var(--brand-ink)]"
                  />
                  <span>{measure.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
              Befund / Dokumentation
            </label>
            <textarea
              id="notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
              rows={4}
              placeholder="Detaillierte Beschreibung des Hautzustands..."
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-[var(--brand-ink)] hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--brand-ink)] disabled:opacity-50"
          >
            {saving ? "Speichere..." : "Speichern"}
          </button>
        </form>

        <div className="mt-8">
          <h3 className="text-sm font-semibold mb-3">Verlauf</h3>
          {assessments.length === 0 ? (
            <EmptyState
              emptyStateType="empty-list"
              icon={Shield}
              title="Noch keine Hautassessments"
              description="Erstelle dein erstes Assessment um den Verlauf zu starten."
            />
          ) : (
            <div className="space-y-2">
              {assessments.map((assessment) => (
                <div key={assessment.id} className="p-3 bg-gray-50 rounded-md">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-sm font-medium">
                        {assessment.skin_condition === "intact" && "Haut intakt"}
                        {assessment.skin_condition === "impaired" && "Haut beeinträchtigt"}
                        {assessment.skin_condition === "at_risk" && "Haut gefährdet"}
                      </span>
                      {assessment.braden_score && (
                        <span className="text-sm text-gray-600 ml-2">
                          (Braden: {assessment.braden_score})
                        </span>
                      )}
                      <p className="text-xs text-gray-500">{assessment.assessment_date}</p>
                    </div>
                    {assessment.decubitus_present && (
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">
                        Dekubitus
                      </span>
                    )}
                  </div>
                  {assessment.notes && (
                    <p className="text-sm text-gray-600 mt-1">{assessment.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8">
          <h3 className="text-sm font-semibold mb-3">Foto-Dokumentation</h3>
          <FotoGalerie patientId={patientId} />
        </div>
      </div>
    </div>
  );
}
