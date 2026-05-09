"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "admin" | "coordinator" | "caregiver" | "billing" | "readonly";
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin / GF",
  coordinator: "PDL / Koordination",
  caregiver: "Pflegekraft",
  billing: "Abrechnung",
  readonly: "Lesezugriff",
};

const ROLES = [
  "admin",
  "coordinator",
  "caregiver",
  "billing",
  "readonly",
] as const;

export default function NutzerVerwaltungPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: router is stable; user is the only meaningful dep
  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") {
      router.replace("/dashboard");
      return;
    }
    apiClient
      .get<UserRow[]>("/api/v1/users")
      .then(setUsers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  async function handleRoleChange(userId: string) {
    setSaving(true);
    try {
      const updated = await apiClient.patch<UserRow>(
        `/api/v1/users/${userId}`,
        { role: editRole },
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)),
      );
      setEditingId(null);
    } catch {
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(userId: string) {
    if (!confirm("Nutzer wirklich deaktivieren?")) return;
    try {
      await apiClient.delete(`/api/v1/users/${userId}`);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, active: false } : u)),
      );
    } catch {}
  }

  async function handleReactivate(userId: string) {
    try {
      const updated = await apiClient.patch<UserRow>(
        `/api/v1/users/${userId}`,
        { active: true },
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, active: updated.active } : u,
        ),
      );
    } catch {}
  }

  function fmtDate(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
          Nutzerverwaltung
        </h1>
        <a
          href="/invite"
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Einladen
        </a>
      </div>

      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <p className="text-slate-400">Laden…</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <th className="px-4 py-3 text-left font-medium text-slate-500">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-slate-500 hidden sm:table-cell">
                    E-Mail
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-slate-500">
                    Rolle
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-slate-500 hidden md:table-cell">
                    Letzter Login
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-slate-500">
                    Aktionen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id} className={`${!u.active ? "opacity-50" : ""}`}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-50">
                      {u.firstName} {u.lastName}
                      {u.id === user?.id && (
                        <span className="ml-2 text-xs text-blue-500">(Du)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      {editingId === u.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs bg-white dark:bg-slate-800"
                            aria-label="Rolle auswählen"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRoleChange(u.id)}
                            disabled={saving}
                            className="text-xs text-blue-600 font-medium hover:text-blue-800 disabled:opacity-50"
                          >
                            {saving ? "…" : "OK"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="text-xs text-slate-500 hover:text-slate-700"
                          >
                            Abbrechen
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {ROLE_LABELS[u.role] ?? u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 hidden md:table-cell">
                      {fmtDate(u.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${u.active ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}
                      >
                        {u.active ? "Aktiv" : "Inaktiv"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== user?.id && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(u.id);
                              setEditRole(u.role);
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800"
                          >
                            Rolle
                          </button>
                          {u.active ? (
                            <button
                              type="button"
                              onClick={() => handleDeactivate(u.id)}
                              className="text-xs text-red-500 hover:text-red-700"
                            >
                              Deaktivieren
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleReactivate(u.id)}
                              className="text-xs text-green-600 hover:text-green-800"
                            >
                              Reaktivieren
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
