"use client";

import { useState, useEffect } from "react";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { getDementiaProfile, saveDementiaProfile } from "@/lib/api/dementia";
import type { DementiaProfile } from "@/types/dementia";
import { useToast } from "@/components/ui/Toaster";

interface DemenzbogenFormProps {
  clientId: string;
  onSuccess?: () => void;
}

export function DemenzbogenForm({ clientId, onSuccess }: DemenzbogenFormProps) {
  const [cognitiveScore, setScore] = useState<number>(0);
  const [assessmentDate, setAssessmentDate] = useState<string>("");
  const [assessmentDateValue, setAssessmentDateValue] = useState<Date | null>(null);
  const [biographyData, setBiographyData] = useState<string>("");
  const [nextAssessmentDate, setNextAssessmentDate] = useState<string>("");
  const [nextAssessmentDateValue, setNextAssessmentDateValue] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    async function loadProfile() {
      try {
        const profile = await getDementiaProfile(clientId);
        if (profile) {
          setScore(profile.cognitiveScore);
          setAssessmentDate(profile.assessmentDate.split("T")[0] ?? "");
          setBiographyData(profile.biographyData);
          setNextAssessmentDate(profile.nextAssessmentDate.split("T")[0] ?? "");
        } else {
          const today = new Date().toISOString().split("T")[0] ?? "";
          setAssessmentDate(today);
          const nextYear = new Date();
          nextYear.setFullYear(nextYear.getFullYear() + 1);
          setNextAssessmentDate(nextYear.toISOString().split("T")[0] ?? "");
        }
      } catch (error) {
        console.error("Error loading dementia profile:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadProfile();
  }, [clientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveDementiaProfile(clientId, {
        cognitiveScore,
        assessmentDate,
        biographyData,
        nextAssessmentDate,
      });
      toast.success("Demenzbogen gespeichert");
      onSuccess?.();
    } catch (error) {
      console.error("Error saving dementia profile:", error);
      toast.error("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[var(--brand-ink)]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <div className="space-y-2">
        <label htmlFor="cognitiveScore" className="text-sm font-semibold text-gray-700 block">
          Kognitiver Score (MMSE/MoCA)
        </label>
        <input
          id="cognitiveScore"
          type="number"
          min={0}
          max={30}
          value={cognitiveScore}
          onChange={(e) => setScore(Number(e.target.value))}
          className="w-full md:w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
          required
        />
        <p className="text-xs text-gray-500">Skala 0-30 (höher = besser)</p>
      </div>

      <div className="space-y-2">
        <OraiDatePicker
          label="Erhebungsdatum"
          value={assessmentDateValue}
          onChange={(date) => {
            if (date) {
              setAssessmentDateValue(date);
              setAssessmentDate(date.toISOString().slice(0, 10));
            }
          }}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="biographyData" className="text-sm font-semibold text-gray-700 block">
          Biografische Daten (Zusammenfassung)
        </label>
        <textarea
          id="biographyData"
          value={biographyData}
          onChange={(e) => setBiographyData(e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
          placeholder="Wichtige biografische Informationen, Lebensereignisse, Präferenzen..."
        />
      </div>

      <div className="space-y-2">
        <OraiDatePicker
          label="Nächstes Assessment"
          value={nextAssessmentDateValue}
          onChange={(date) => {
            if (date) {
              setNextAssessmentDateValue(date);
              setNextAssessmentDate(date.toISOString().slice(0, 10));
            }
          }}
        />
      </div>

      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          disabled={isSaving}
          className="flex-1 md:flex-none px-4 py-2 bg-[var(--brand-ink)] text-white text-sm font-semibold rounded-lg hover:bg-[var(--brand-slate)] disabled:opacity-50 transition-colors"
        >
          {isSaving ? "Speichern..." : "Speichern"}
        </button>
      </div>
    </form>
  );
}
