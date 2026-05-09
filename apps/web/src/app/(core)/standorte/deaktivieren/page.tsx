"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { StandortSelector } from "@/components/organismen/StandortSelector";

export default function StandortDeaktivierenPage() {
  const router = useRouter();
  const { activeSubTenant, subTenants } = useSubTenant();
  const [confirmName, setConfirmName] = useState("");
  const [isDeactivating, setIsDeactivating] = useState(false);

  const handleDeactivate = async () => {
    if (!activeSubTenant) return;

    if (confirmName !== activeSubTenant.name) {
      alert("Der eingegebene Name stimmt nicht mit dem aktuellen Standortnamen überein.");
      return;
    }

    setIsDeactivating(true);
    try {
      // TODO: Implement actual deactivation logic
      console.log("Deactivating standort:", activeSubTenant);
      // Simulate successful deactivation
      // In real implementation, this would call an API endpoint
      router.push("/standorte");
    } catch (error) {
      console.error("Failed to deactivate standort:", error);
      setIsDeactivating(false);
    }
  };

  if (!activeSubTenant) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">Standort deaktivieren</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Bitte wählen Sie zunächst einen Standort aus.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Standort deaktivieren</h1>

      <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-6">
        <h2 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
          Achtung: Deaktivierung des Standorts
        </h2>
        <p className="text-yellow-700 dark:text-yellow-300">
          Die Deaktivierung des Standorts "{activeSubTenant.name}" kann nicht rückgängig gemacht
          werden. Alle Daten bleiben erhalten, aber der Standort ist für neue Touren und
          Dokumentationen nicht mehr verfügbar.
        </p>
      </div>

      <div className="space-y-4">
        <p className="text-slate-700 dark:text-slate-300">
          Um die Deaktivierung zu bestätigen, geben Sie bitte den vollständigen Namen des Standorts
          ein:
        </p>

        <div>
          <label htmlFor="confirm-name" className="block text-sm font-medium mb-1">
            Standortname zur Bestätigung *
          </label>
          <input
            type="text"
            id="confirm-name"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={activeSubTenant.name}
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            disabled={isDeactivating}
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleDeactivate}
            disabled={isDeactivating || confirmName !== activeSubTenant.name}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDeactivating ? "Wird deaktiviert..." : "Standort deaktivieren"}
          </button>
        </div>
      </div>
    </div>
  );
}
