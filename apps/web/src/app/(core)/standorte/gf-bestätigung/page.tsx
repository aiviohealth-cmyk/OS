"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { StandortSelector } from "@/components/organismen/StandortSelector";

export default function GfBestaetigungPage() {
  const router = useRouter();
  const { activeSubTenant } = useSubTenant();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      // TODO: Implement actual confirmation logic
      console.log("Confirming GF for standort:", activeSubTenant);
      // Simulate successful confirmation
      // In real implementation, this would call an API endpoint
      router.push("/standorte");
    } catch (error) {
      console.error("Failed to confirm GF:", error);
      setIsSubmitting(false);
    }
  };

  if (!activeSubTenant) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">GF-Bestätigung</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Bitte wählen Sie zunächst einen Standort aus.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">GF-Bestätigung für {activeSubTenant.name}</h1>

      <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
        <h2 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-2">
          Bestätigung der Geschäftsführung
        </h2>
        <p className="text-blue-700 dark:text-blue-300">
          Als Geschäftsführer bestätige ich hiermit, dass ich die Verantwortung für den Standort "
          {activeSubTenant.name}" übernehme und die entsprechenden rechtlichen und organisatorischen
          Verpflichtungen erfülle.
        </p>
      </div>

      <div className="prose dark:prose-invert mb-8">
        <h3 className="text-base font-semibold mb-2">Rechtliche Hinweise</h3>
        <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
          <li>Die Bestätigung erfolgt gemäß §13 Abs. 1 SGB XI</li>
          <li>Die Verantwortung umfasst die Einhaltung aller gesetzlichen Vorgaben</li>
          <li>Die Bestätigung ist jederzeit widerrufbar</li>
          <li>Bei Wechsel der Geschäftsführung ist eine neue Bestätigung erforderlich</li>
        </ul>
      </div>

      <div className="flex items-start space-x-2 mb-6">
        <input
          type="checkbox"
          id="confirmation"
          required
          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="confirmation" className="text-sm text-slate-700 dark:text-slate-300">
          Ich bestätige hiermit, dass ich die Verantwortung für den Standort übernehme und die oben
          genannten rechtlichen Hinweise zur Kenntnis genommen habe.
        </label>
      </div>

      <div className="flex justify-end space-x-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Wird bestätigt..." : "Bestätigen"}
        </button>
      </div>
    </div>
  );
}
