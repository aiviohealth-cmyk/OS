"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubTenant } from "@/contexts/SubTenantContext";

const STANDORT_TYPEN = [
  { value: "ambulant", label: "Ambulanter Pflegedienst" },
  { value: "wg", label: "Wohngemeinschaft" },
  { value: "tagespflege", label: "Tagespflege" },
  { value: "intensiv", label: "Intensivpflege" },
  { value: "sonstiges", label: "Sonstiges" },
];

export default function StandortAnlegenPage() {
  const router = useRouter();
  const { switchTo } = useSubTenant();
  const [formData, setFormData] = useState({
    name: "",
    type: "ambulant" as const,
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement actual creation logic
    console.log("Creating standort:", formData);
    // Simulate successful creation and switch to new subTenant
    // In real implementation, this would call an API endpoint
    const mockNewSubTenantId = "new-sub-tenant-id";
    await switchTo(mockNewSubTenantId);
    router.push("/standorte");
  };

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Neuen Standort anlegen</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1">
            Name des Standorts *
          </label>
          <input
            type="text"
            id="name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="z.B. AIvio Berlin-Mitte"
          />
        </div>

        <div>
          <label htmlFor="type" className="block text-sm font-medium mb-1">
            Art des Standorts *
          </label>
          <select
            id="type"
            required
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STANDORT_TYPEN.map((typ) => (
              <option key={typ.value} value={typ.value}>
                {typ.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-1">
            Beschreibung (optional)
          </label>
          <textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Beschreiben Sie den Standort..."
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Standort anlegen
          </button>
        </div>
      </form>
    </div>
  );
}
