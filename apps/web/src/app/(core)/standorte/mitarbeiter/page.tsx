"use client";

import { useState } from "react";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { StandortSelector } from "@/components/organismen/StandortSelector";

// Mock data for demonstration
const mockEmployees = [
  { id: "emp-001", name: "Anna Müller", role: "Pflegefachkraft", status: "active" },
  { id: "emp-002", name: "Thomas Schmidt", role: "Pflegehelfer", status: "active" },
  { id: "emp-003", name: "Sarah Becker", role: "Leitung", status: "active" },
  { id: "emp-004", name: "Michael Wagner", role: "Pflegefachkraft", status: "inactive" },
];

export default function StandorteMitarbeiterPage() {
  const { activeSubTenant } = useSubTenant();
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEmployees = mockEmployees.filter((emp) => {
    const matchesFilter = filter === "all" || emp.status === filter;
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.role.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Mitarbeiter</h1>
        {activeSubTenant && (
          <span className="text-sm text-slate-600 dark:text-slate-400">
            Standort: {activeSubTenant.name}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <label htmlFor="search" className="sr-only">
            Suchen
          </label>
          <div className="relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-5 w-5 text-slate-400"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <input
              type="text"
              id="search"
              className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800"
              placeholder="Mitarbeiter suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              filter === "all"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Alle
          </button>
          <button
            type="button"
            onClick={() => setFilter("active")}
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              filter === "active"
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Aktiv
          </button>
          <button
            type="button"
            onClick={() => setFilter("inactive")}
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              filter === "inactive"
                ? "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Inaktiv
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 shadow overflow-hidden rounded-lg">
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {filteredEmployees.map((employee) => (
            <li
              key={employee.id}
              className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {employee.name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{employee.role}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <span
                    className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      employee.status === "active"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                    }`}
                  >
                    {employee.status === "active" ? "Aktiv" : "Inaktiv"}
                  </span>
                  <button
                    type="button"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium"
                  >
                    Bearbeiten
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {filteredEmployees.length === 0 && (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            Keine Mitarbeiter gefunden
          </div>
        )}
      </div>
    </div>
  );
}
