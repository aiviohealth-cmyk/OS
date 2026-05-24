"use client";

import { useState, useEffect } from "react";
import {
  getUsers,
  updateUserScope,
  createUser,
  type CreateUserInput,
  type User as UserType,
} from "@/lib/api/users";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { getTenants } from "@/lib/api/tenants";
import { Button } from "@/components/atoms/Button";
import { Select } from "@/components/atoms/Select";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";
import { EditUserModal } from "@/components/nutzerverwaltung/EditUserModal";

// ─── Types ───────────────────────────────────────────────────────────────────

type User = UserType;

interface SubTenant {
  id: string;
  name: string;
}

interface Tenant {
  id: string;
  name: string;
}

// ─── User Scope Assignment ───────────────────────────────────────────────────

export default function Nutzerverwaltung() {
  const [users, setUsers] = useState<User[]>([]);
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("all");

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
      try {
        const tenantData = await getTenants();
        setTenants(tenantData);
      } catch (err) {
        console.error("Failed to load tenants:", err);
      }
      setLoading(false);
    };
    load();
  }, []);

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

  const handleEditClick = (user: User) => {
    setEditingUser(user);
  };

  const handleUserUpdated = (updatedUser: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    setEditingUser(null);
  };

  const getRoleLabel = (role: string) => {
    const roleLabels: Record<string, string> = {
      admin: "GF",
      coordinator: "PDL",
      caregiver: "Pflegefachkraft",
      pflegehilfe: "Pflegehilfskraft",
      billing: "Verwaltung",
      readonly: "Nur lesen",
    };
    return roleLabels[role] || role;
  };

  const getQualificationLabel = (qualification?: string | null) => {
    if (!qualification) return "-";
    const qualLabels: Record<string, string> = {
      pflegefachkraft: "Pflegefachkraft",
      pflegehilfskraft: "Pflegehilfskraft",
      pflegeassistent: "Pflegeassistent",
      auszubildende: "Auszubildende",
      honorarkraft: "Honorarkraft",
      sonstige: "Sonstige",
    };
    return qualLabels[qualification] || "-";
  };

  const getScopeLabel = (scopeLevel: string, subTenantIds?: string[]) => {
    const tenantName = tenants[0]?.name ?? "Mandant";
    if (scopeLevel === "group") return "Gruppe";
    if (scopeLevel === "tenant") return tenantName;
    if (scopeLevel === "sub_tenant" && subTenantIds && subTenantIds.length > 0) {
      const subTenant = subTenants.find((st) => st.id === subTenantIds[0]);
      return subTenant ? `${tenantName} › ${subTenant.name}` : tenantName;
    }
    return tenantName;
  };

  const filteredUsers =
    activeFilter === "all"
      ? users
      : users.filter((user) => {
          if (activeFilter === "group") return user.scopeLevel === "group";
          if (activeFilter === "tenant") return user.scopeLevel === "tenant";
          return user.subTenantIds?.includes(activeFilter);
        });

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

      <div className="mb-4">
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              activeFilter === "all"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            Alle
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("group")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              activeFilter === "group"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            Gruppe
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("tenant")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              activeFilter === "tenant"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            Mandant
          </button>
          {subTenants.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveFilter(st.id)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                activeFilter === st.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-6 gap-4 p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-300">
          <div>Nachname</div>
          <div>Vorname</div>
          <div>Rechteprofil</div>
          <div>Qualifikation</div>
          <div>Mandant+Teilmandant</div>
          <div />
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {filteredUsers.map((user) => (
            <div key={user.id} className="grid grid-cols-6 gap-4 p-4 items-center">
              <div className="font-medium text-slate-900 dark:text-slate-50">{user.lastName}</div>
              <div className="text-slate-900 dark:text-slate-50">{user.firstName}</div>
              <div>
                <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  {getRoleLabel(user.role)}
                </span>
              </div>
              <div className="text-slate-900 dark:text-slate-50">
                {getQualificationLabel(user.primaryQualification)}
              </div>
              <div className="text-slate-900 dark:text-slate-50">
                {getScopeLabel(user.scopeLevel, user.subTenantIds)}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleEditClick(user)}
                  className="p-2 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                  aria-label="Bearbeiten"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </button>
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
              <option value="admin">GF</option>
              <option value="coordinator">PDL</option>
              <option value="caregiver">Pflegefachkraft</option>
              <option value="pflegehilfe">Pflegehilfskraft</option>
              <option value="billing">Verwaltung</option>
              <option value="readonly">Nur lesen</option>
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

      <EditUserModal
        isOpen={!!editingUser}
        onClose={() => setEditingUser(null)}
        user={editingUser}
        onUpdated={handleUserUpdated}
      />
    </div>
  );
}
