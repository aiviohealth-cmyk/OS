"use client";

import { useState, useEffect } from "react";
import { getUsers, updateUserScope, createUser, type CreateUserInput } from "@/lib/api/users";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Button } from "@/components/atoms/Button";
import { Select } from "@/components/atoms/Select";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";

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
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const usersData = await getUsers();
        setUsers(usersData);
      } catch (err) {
        console.error("Failed to load users:", err);
        setError("Nutzer konnten nicht geladen werden.");
      }
      try {
        const subData = await getSubTenants();
        setSubTenants(subData);
      } catch (err) {
        console.error("Failed to load sub-tenants:", err);
      }
      setLoading(false);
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
      await Promise.all(
        users.map((user) => updateUserScope(user.id, user.scopeLevel, user.subTenantIds))
      );
      alert("Änderungen erfolgreich gespeichert");
    } catch (error) {
      console.error("Failed to save permissions:", error);
      alert("Fehler beim Speichern der Änderungen");
    } finally {
      setSaving(false);
    }
  };

  const handleAddUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const role = formData.get("role") as CreateUserInput["role"];

    try {
      const newUser = await createUser({
        email,
        firstName,
        lastName,
        role,
        scopeLevel: "tenant",
        subTenantIds: [],
      });
      setUsers((prev) => [...prev, newUser]);
      setIsAddModalOpen(false);
    } catch (error) {
      console.error("Failed to create user:", error);
      alert("Fehler beim Erstellen des Nutzers");
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Nutzerverwaltung</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsAddModalOpen(true)}>
            Nutzer hinzufügen
          </Button>
          <Button variant="primary" onClick={handleSave} isLoading={saving}>
            Speichern
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-5 gap-4 p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-300">
          <div className="col-span-2">Nutzer</div>
          <div>Berechtigung</div>
          <div className="col-span-2">Zugewiesene Teilmandanten</div>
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
                  <option value="sub_tenant">Teilmandant</option>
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
                    {user.scopeLevel === "group"
                      ? "Keine Teilmandanten-Zuweisung"
                      : "Alle Teilmandanten"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Nutzer hinzufügen"
      >
        <form onSubmit={handleAddUser} className="space-y-4">
          <Input name="email" type="email" label="E-Mail" placeholder="name@beispiel.de" required />
          <Input name="firstName" label="Vorname" placeholder="Max" required />
          <Input name="lastName" label="Nachname" placeholder="Mustermann" required />
          <div>
            <label
              htmlFor="role"
              className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
            >
              Rolle
            </label>
            <select
              name="role"
              id="role"
              defaultValue="caregiver"
              className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            >
              <option value="admin">Admin</option>
              <option value="coordinator">Koordinator</option>
              <option value="caregiver">Pflegekraft</option>
              <option value="billing">Abrechnung</option>
              <option value="readonly">Nur lesen</option>
              <option value="pflegehilfe">Pflegehilfe</option>
            </select>
          </div>
          <div className="flex gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Abbrechen
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Erstellen
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
