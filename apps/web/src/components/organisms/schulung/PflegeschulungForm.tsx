"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/Toaster";

interface PflegeschulungFormData {
  educationDate: string;
  topic: string;
  attendee: string;
  comprehensionConfirmed: boolean;
}

interface PflegeschulungFormProps {
  patientId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function PflegeschulungForm({ patientId, onSuccess, onCancel }: PflegeschulungFormProps) {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<PflegeschulungFormData>({
    educationDate: new Date().toISOString().split("T")[0] ?? "",
    topic: "",
    attendee: "",
    comprehensionConfirmed: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.topic.trim() || !formData.attendee.trim()) {
      toast.error("Bitte alle Pflichtfelder ausfüllen");
      return;
    }

    setIsSubmitting(true);
    try {
      const { createCaregiverEducation } = await import("@/lib/api/skin-assessments");
      await createCaregiverEducation(patientId, {
        educationDate: formData.educationDate,
        topic: formData.topic,
        attendee: formData.attendee,
        comprehensionConfirmed: formData.comprehensionConfirmed,
      });

      toast.success("Schulung erfolgreich dokumentiert");
      onSuccess?.();
    } catch (error) {
      console.error("Error creating caregiver education:", error);
      toast.error("Fehler beim Speichern der Schulung");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200"
    >
      <h3 className="text-lg font-semibold text-gray-900">Pflegeschulung dokumentieren</h3>

      <div>
        <label htmlFor="educationDate" className="block text-sm font-medium text-gray-700">
          Datum
        </label>
        <input
          type="date"
          id="educationDate"
          value={formData.educationDate}
          onChange={(e) => setFormData({ ...formData, educationDate: e.target.value })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)] sm:text-sm"
          required
        />
      </div>

      <div>
        <label htmlFor="topic" className="block text-sm font-medium text-gray-700">
          Thema
        </label>
        <input
          type="text"
          id="topic"
          value={formData.topic}
          onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
          placeholder="z.B. Hautintegrität, Wundmanagement"
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)] sm:text-sm"
          required
        />
      </div>

      <div>
        <label htmlFor="attendee" className="block text-sm font-medium text-gray-700">
          Anwesende
        </label>
        <input
          type="text"
          id="attendee"
          value={formData.attendee}
          onChange={(e) => setFormData({ ...formData, attendee: e.target.value })}
          placeholder="Namen der Teilnehmenden"
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)] sm:text-sm"
          required
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="comprehensionConfirmed"
          checked={formData.comprehensionConfirmed}
          onChange={(e) => setFormData({ ...formData, comprehensionConfirmed: e.target.checked })}
          className="h-4 w-4 rounded border-gray-300 text-[var(--brand-ink)] focus:ring-[var(--color-info)]"
        />
        <label htmlFor="comprehensionConfirmed" className="text-sm text-gray-700">
          Verständnis bestätigt
        </label>
      </div>

      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-[var(--brand-ink)] hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-info)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Speichere..." : "Speichern"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-info)]"
          >
            Abbrechen
          </button>
        )}
      </div>
    </form>
  );
}
