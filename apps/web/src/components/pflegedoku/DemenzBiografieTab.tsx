"use client";

import { useToast } from "@/components/ui/Toaster";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { useEffect, useState } from "react";
import { ClipboardList, User } from "lucide-react";
import { ReassessmentBadge } from "./ReassessmentBadge";
import { ÜberleitungWizard } from "./UberleitungWizard";
import { EmptyState } from "@/components/ui/EmptyState";

interface DementiaAssessment {
  id: string;
  client_id: string;
  mini_cog_score?: number | null;
  mmst_score?: number | null;
  assessment_date: string;
  assessor_id: string;
  assessor_name?: string;
  notes?: string;
}

interface RelationshipBiography {
  id: string;
  client_id: string;
  biografie_text: string;
  bezugsperson_id?: string;
  bezugsperson_name?: string;
  created_at: string;
  updated_at: string;
}

interface TourContinuityScore {
  score: number;
  total_visits: number;
  same_caregiver_visits: number;
  continuity_percentage: number;
}

export function DemenzBiografieTab({ patientId }: { patientId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<"assessments" | "biography">("assessments");
  const [assessments, setAssessments] = useState<DementiaAssessment[]>([]);
  const [biography, setBiography] = useState<RelationshipBiography | null>(null);
  const [continuityScore, setContinuityScore] = useState<TourContinuityScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const toast = useToast();

  const [assessmentForm, setAssessmentForm] = useState({
    mini_cog_score: "",
    mmst_score: "",
    assessment_date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const [biographyForm, setBiographyForm] = useState({
    biografie_text: "",
    bezugsperson_name: "",
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetch functions only depend on patientId
  useEffect(() => {
    fetchAssessments();
    fetchBiography();
    fetchContinuityScore();
  }, [patientId]);

  const fetchAssessments = async () => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/dementia-assessments`);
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

  const fetchBiography = async () => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/relationship-biography`);
      if (response.ok) {
        const data = await response.json();
        setBiography(data);
        if (data) {
          setBiographyForm({
            biografie_text: data.biografie_text || "",
            bezugsperson_name: data.bezugsperson_name || "",
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch biography:", error);
    }
  };

  const fetchContinuityScore = async () => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/tour-continuity`);
      if (response.ok) {
        const data = await response.json();
        setContinuityScore(data);
      }
    } catch (error) {
      console.error("Failed to fetch continuity score:", error);
    }
  };

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/dementia-assessments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mini_cog_score: assessmentForm.mini_cog_score
            ? Number.parseInt(assessmentForm.mini_cog_score, 10)
            : null,
          mmst_score: assessmentForm.mmst_score
            ? Number.parseInt(assessmentForm.mmst_score, 10)
            : null,
          assessment_date: assessmentForm.assessment_date,
          notes: assessmentForm.notes,
        }),
      });

      if (response.ok) {
        toast.success("Demenz-Assessment wurde gespeichert");
        setAssessmentForm({
          mini_cog_score: "",
          mmst_score: "",
          assessment_date: new Date().toISOString().split("T")[0],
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

  const handleSaveBiography = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/relationship-biography`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biografie_text: biographyForm.biografie_text,
          bezugsperson_name: biographyForm.bezugsperson_name,
        }),
      });

      if (response.ok) {
        toast.success("Biografie wurde gespeichert");
        fetchBiography();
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
        <div className="flex">
          <button
            type="button"
            onClick={() => setActiveSubTab("assessments")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors sm:text-sm ${
              activeSubTab === "assessments"
                ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Assessments
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("biography")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors sm:text-sm ${
              activeSubTab === "biography"
                ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Biografie & Beziehung
          </button>
        </div>
        <div className="flex items-center gap-2 pr-4">
          <ReassessmentBadge patientId={patientId} />
          <button
            type="button"
            onClick={() => setShowWizard(true)}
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            Überleitung
          </button>
        </div>
      </div>

      {showWizard && (
        <ÜberleitungWizard
          patientId={patientId}
          onComplete={() => {
            setShowWizard(false);
            fetchAssessments();
          }}
          onClose={() => setShowWizard(false)}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        {activeSubTab === "assessments" && (
          <div className="space-y-6">
            {continuityScore && (
              <div className="bg-[var(--brand-mist)] p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-[var(--brand-ink)]">
                  Tour-Kontinuitäts-Score
                </h3>
                <div className="mt-2 flex items-center gap-4">
                  <div className="text-2xl font-bold text-[var(--brand-ink)]">
                    {continuityScore.continuity_percentage}%
                  </div>
                  <div className="text-sm text-[var(--brand-ink)]">
                    {continuityScore.same_caregiver_visits} von {continuityScore.total_visits}{" "}
                    Besuchen mit gleicher Pflegekraft
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveAssessment} className="space-y-4">
              <h3 className="text-sm font-semibold">Neues Assessment erfassen</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mini-cog" className="block text-sm font-medium text-gray-700">
                    Mini-Cog Score (0-5)
                  </label>
                  <input
                    id="mini-cog"
                    type="number"
                    min="0"
                    max="5"
                    value={assessmentForm.mini_cog_score}
                    onChange={(e) =>
                      setAssessmentForm({ ...assessmentForm, mini_cog_score: e.target.value })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                    placeholder="0-5"
                  />
                </div>

                <div>
                  <label htmlFor="mmst" className="block text-sm font-medium text-gray-700">
                    MMST Score (0-30)
                  </label>
                  <input
                    id="mmst"
                    type="number"
                    min="0"
                    max="30"
                    value={assessmentForm.mmst_score}
                    onChange={(e) =>
                      setAssessmentForm({ ...assessmentForm, mmst_score: e.target.value })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                    placeholder="0-30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="assessment-date"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Datum
                  </label>
                  <AivioDatePicker
                    value={
                      assessmentForm.assessment_date
                        ? new Date(assessmentForm.assessment_date)
                        : null
                    }
                    onChange={(date) =>
                      setAssessmentForm({
                        ...assessmentForm,
                        assessment_date: date?.toISOString().split("T")[0] || "",
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="assessment-notes"
                  className="block text-sm font-medium text-gray-700"
                >
                  Notizen
                </label>
                <textarea
                  id="assessment-notes"
                  value={assessmentForm.notes}
                  onChange={(e) => setAssessmentForm({ ...assessmentForm, notes: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  rows={3}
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

            <div>
              <h3 className="text-sm font-semibold mb-2">Verlauf</h3>
              {assessments.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Keine Assessments"
                  description="Noch keine Demenz-Assessments erfasst. Das erste Assessment liefert die Baseline für den weiteren Verlauf."
                  emptyStateType="empty-list"
                />
              ) : (
                <div className="space-y-2">
                  {assessments.map((assessment) => (
                    <div key={assessment.id} className="p-3 bg-gray-50 rounded-md">
                      <div className="flex justify-between items-start">
                        <div>
                          {assessment.mini_cog_score !== null && (
                            <span className="text-sm font-medium">
                              Mini-Cog: {assessment.mini_cog_score}/5{" "}
                            </span>
                          )}
                          {assessment.mmst_score !== null && (
                            <span className="text-sm font-medium">
                              MMST: {assessment.mmst_score}/30
                            </span>
                          )}
                          <p className="text-xs text-gray-500">{assessment.assessment_date}</p>
                        </div>
                      </div>
                      {assessment.notes && (
                        <p className="text-sm text-gray-600 mt-1">{assessment.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSubTab === "biography" &&
          (!biography || !biography.biografie_text ? (
            <EmptyState
              icon={User}
              title="Biografie & Beziehung"
              description="Noch keine biografischen Informationen erfasst. Die Biografie hilft, die Person hinter der Pflegebedürftigkeit zu verstehen."
              action={{
                label: "Biografie erstellen +",
                onClick: () => {
                  setBiographyForm({ biografie_text: "", bezugsperson_name: "" });
                },
              }}
              emptyStateType="first-use"
            />
          ) : (
            <form onSubmit={handleSaveBiography} className="space-y-4">
              <div>
                <label htmlFor="bezugsperson" className="block text-sm font-medium text-gray-700">
                  Bezugsperson
                </label>
                <input
                  id="bezugsperson"
                  type="text"
                  value={biographyForm.bezugsperson_name}
                  onChange={(e) =>
                    setBiographyForm({ ...biographyForm, bezugsperson_name: e.target.value })
                  }
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  placeholder="Name der Bezugsperson"
                />
              </div>

              <div>
                <label htmlFor="biografie-text" className="block text-sm font-medium text-gray-700">
                  Biografie & Beziehungsgestaltung
                </label>
                <textarea
                  id="biografie-text"
                  value={biographyForm.biografie_text}
                  onChange={(e) =>
                    setBiographyForm({ ...biographyForm, biografie_text: e.target.value })
                  }
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] sm:text-sm"
                  rows={8}
                  placeholder="Biografische Informationen, Vorlieben, Gewohnheiten, wichtige Beziehungen..."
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
          ))}
      </div>
    </div>
  );
}
