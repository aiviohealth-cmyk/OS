"use client";

import { docClient } from "@/lib/api/documentation";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { Input } from "@/components/atoms/Input";

interface VisitNote {
  timestamp: string;
  observations: string;
  actions: string;
}

export default function VisitNotePage() {
  const router = useRouter();
  const params = useParams();
  const patientId = params?.patientId as string;
  const entryId = params?.entryId as string;

  const [formData, setFormData] = useState<VisitNote>({
    timestamp: new Date().toISOString(),
    observations: "",
    actions: "",
  });
  const [nextReviewDate, setNextReviewDate] = useState<Date | null | undefined>(null);
  const [nextReviewTime, setNextReviewTime] = useState("");
  const nextReview = useMemo(() => {
    if (!nextReviewDate) return "";
    const d = new Date(nextReviewDate);
    const [h, m] = nextReviewTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString().slice(0, 16);
  }, [nextReviewDate, nextReviewTime]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const observationsRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    observationsRef.current?.focus();
  }, []);

  const handleSave = async (status: "DRAFT" | "FINAL" = "DRAFT") => {
    try {
      setSaving(true);
      setError(null);

      const content = {
        timestamp: formData.timestamp,
        observations: formData.observations,
        actions: formData.actions,
        nextReview: nextReview || undefined,
      };

      await docClient.updateDocumentEntry(entryId, { content, status });

      if (status === "FINAL") {
        await docClient.signDocumentEntry(entryId);
      }

      router.push(`/doku/${patientId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save visit note");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Quick Visit Note</h1>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="mb-6">
            <label htmlFor="observations" className="block text-sm font-medium text-gray-700 mb-2">
              Beobachtungen / Findings
            </label>
            <textarea
              id="observations"
              ref={observationsRef}
              value={formData.observations}
              onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
              placeholder="Was haben Sie beobachtet? Wie geht es dem Patienten?"
              className="w-full h-32 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent resize-none text-base"
            />
          </div>

          <div className="mb-6">
            <label htmlFor="actions" className="block text-sm font-medium text-gray-700 mb-2">
              Maßnahmen / Actions
            </label>
            <textarea
              id="actions"
              value={formData.actions}
              onChange={(e) => setFormData({ ...formData, actions: e.target.value })}
              placeholder="Welche Maßnahmen wurden durchgeführt?"
              className="w-full h-24 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent resize-none text-base"
            />
          </div>

          <div className="space-y-2 mb-8">
            <OraiDatePicker
              label="Nächste Kontrolle (Optional)"
              value={nextReviewDate}
              onChange={setNextReviewDate}
            />
            <Input
              label="Uhrzeit (Optional)"
              type="time"
              value={nextReviewTime}
              onChange={(e) => setNextReviewTime(e.target.value)}
            />
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => handleSave("DRAFT")}
              disabled={saving}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-900 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="button"
              onClick={() => handleSave("FINAL")}
              disabled={saving || !formData.observations.trim()}
              className="flex-1 px-6 py-3 bg-[var(--brand-ink)] text-white rounded-lg font-semibold hover:bg-[var(--brand-slate)] disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Sign & Save"}
            </button>
          </div>
        </div>

        <div className="mt-4 text-xs text-gray-500 text-center">
          Auto-saved to device when offline
        </div>
      </div>
    </div>
  );
}
