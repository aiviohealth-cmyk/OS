"use client";

import { useState } from "react";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { StandortSelector } from "@/components/organismen/StandortSelector";

// Mock data for demonstration
const mockUsers = [
  {
    id: "user-001",
    name: "Anna Müller",
    email: "anna.mueller@aivio.local",
    role: "Pflegefachkraft",
    status: "active",
  },
  {
    id: "user-002",
    name: "Thomas Schmidt",
    email: "thomas.schmidt@aivio.local",
    role: "Pflegehelfer",
    status: "active",
  },
  {
    id: "user-003",
    name: "Sarah Becker",
    email: "sarah.becker@aivio.local",
    role: "Leitung",
    status: "active",
  },
  {
    id: "user-004",
    name: "Michael Wagner",
    email: "michael.wagner@aivio.local",
    role: "Pflegefachkraft",
    status: "inactive",
  },
];

export default function NutzerverwaltungPage() {
  const { activeSubTenant } = useSubTenant();
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showInviteModal, setShowInviteModal] = useState(false);

  const filteredUsers = mockUsers.filter((user) => {
    const matchesFilter = filter === "all" || user.status === filter;
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Nutzerverwaltung</h1>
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
              placeholder="Nutzer suchen..."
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
          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className="px-3 py-2 text-sm font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700"
          >
            Einladen
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 shadow overflow-hidden rounded-lg">
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {filteredUsers.map((user) => (
            <li
              key={user.id}
              className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {user.name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{user.role}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <span
                    className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      user.status === "active"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                    }`}
                  >
                    {user.status === "active" ? "Aktiv" : "Inaktiv"}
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
        {filteredUsers.length === 0 && (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            Keine Nutzer gefunden
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Nutzer einladen</h2>
            <form className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  id="name"
                  required
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">
                  E-Mail-Adresse *
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="role" className="block text-sm font-medium mb-1">
                  Rolle *
                </label>
                <select
                  id="role"
                  required
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="pflegefachkraft">Pflegefachkraft</option>
                  <option value="pflegehelfer">Pflegehelfer</option>
                  <option value="leitung">Leitung</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Einladen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
