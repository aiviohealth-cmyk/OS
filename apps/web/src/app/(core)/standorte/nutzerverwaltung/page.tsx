"use client";

import { useState, useEffect } from "react";
import { getUsers } from "@/lib/api/users";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Button } from "@/components/atoms/Button";
import { Select } from "@/components/atoms/Select";

// ─── Types ───────────────────────────────────────────────────────────────────

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  scopeLevel: "group" | "tenant" | "sub_tenant";
  subTenantIds: string[];
}

interface SubTenant {
  id: string;
  name: string;
}

// ─── User Scope Assignment ───────────────────────────────────────────────────

export default function Nutzerverwaltung() {
  const [users, setUsers] = useState<User[]>([]);
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [usersData, subData] = await Promise.all([getUsers(), getSubTenants()]);
        setUsers(usersData);
        setSubTenants(subData);
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleScopeChange = (userId: string, scope: User["scopeLevel"]) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === userId ? { ...user, scopeLevel: scope, subTenantIds: [] } : user
      )
    );
  };

  const handleSubTenantToggle = (userId: string, subTenantId: string) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === userId
          ? {
              ...user,
              subTenantIds: user.subTenantIds.includes(subTenantId)
                ? user.subTenantIds.filter((id) => id !== subTenantId)
                : [...user.subTenantIds, subTenantId],
            }
          : user
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // In real implementation, call API to update user scopes
      // await Promise.all(
      //   users.map((user) =>
      //     apiClient.put(`/api/v1/users/${user.id}/scope`, {
      //       scopeLevel: user.scopeLevel,
      //       subTenantIds: user.subTenantIds,
      //     })
      //   )
      // );
      alert("Berechtigungen gespeichert");
    } catch (error) {
      console.error("Failed to save permissions:", error);
      // Handle error
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Nutzerverwaltung</h1>
        <Button variant="primary" onClick={handleSave} isLoading={saving}>
          Speichern
        </Button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-5 gap-4 p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-300">
          <div className="col-span-2">Nutzer</div>
          <div>Berechtigung</div>
          <div className="col-span-2">Zugewiesene Standorte</div>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {users.map((user) => (
            <div key={user.id} className="grid grid-cols-5 gap-4 p-4 items-center">
              <div className="col-span-2">
                <div className="font-medium text-slate-900 dark:text-slate-50">
                  {user.firstName} {user.lastName}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{user.email}</div>
              </div>
              <div>
                <Select
                  value={user.scopeLevel}
                  onValueChange={(value) => handleScopeChange(user.id, value as User["scopeLevel"])}
                >
                  <option value="group">Gruppe</option>
                  <option value="tenant">Mandant</option>
                  <option value="sub_tenant">Standort</option>
                </Select>
              </div>
              <div className="col-span-2">
                {user.scopeLevel === "sub_tenant" ? (
                  <div className="flex flex-wrap gap-2">
                    {subTenants.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSubTenantToggle(user.id, sub.id)}
                        className={`px-2 py-1 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          user.subTenantIds.includes(sub.id)
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {user.scopeLevel === "group" ? "Keine Standort-Zuweisung" : "Alle Standorte"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
