"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/molecules/Modal";
import { EditUserModal } from "@/components/nutzerverwaltung/EditUserModal";
import { GenerateResetCodeModal } from "@/components/nutzerverwaltung/GenerateResetCodeModal";
import { QPill } from "@/components/ui/QPill";
import { RechteprofilBadge } from "@/components/ui/RechteprofilBadge";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { getTenants } from "@/lib/api/tenants";
import {
  type CreateUserInput,
  type User as UserType,
  createUser,
  getUsers,
  updateUserScope,
} from "@/lib/api/users";
import { useEffect, useState } from "react";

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
  const [resetCodeUser, setResetCodeUser] = useState<User | null>(null);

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

  const handleResetCodeClick = (user: User) => {
    setResetCodeUser(user);
  };

  const handleUserUpdated = (updatedUser: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    setEditingUser(null);
  };

  const getRechteprofilCode = (role: string): "GF" | "PDL" | "PFK" | "PHK" | "VW" => {
    const roleMap: Record<string, "GF" | "PDL" | "PFK" | "PHK" | "VW"> = {
      admin: "GF",
      coordinator: "PDL",
      caregiver: "PFK",
      pflegehilfe: "PHK",
      billing: "VW",
      readonly: "VW",
    };
    return roleMap[role] || "VW";
  };

  const getQualificationKey = (
    qualification?: string | null
  ): "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung" => {
    if (!qualification) return "verwaltung";
    const qualMap: Record<
      string,
      "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung"
    > = {
      pflegefachkraft: "fachkraft",
      pflegehilfskraft: "hilfskraft",
      pflegeassistent: "hilfskraft",
      auszubildende: "hilfskraft",
      honorarkraft: "fachkraft",
      sonder: "hilfskraft",
    };
    return qualMap[qualification] || "verwaltung";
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
    return <div className="p-4 text-center text-gray-500">Lädt…</div>;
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
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50">Nutzerverwaltung</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsAddModalOpen(true)}>
            + Nutzer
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
                ? "bg-[var(--brand-ink)] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            }`}
          >
            Alle
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("group")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              activeFilter === "group"
                ? "bg-[var(--brand-ink)] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            }`}
          >
            Gruppe
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("tenant")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              activeFilter === "tenant"
                ? "bg-[var(--brand-ink)] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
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
                  ? "bg-[var(--brand-ink)] text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="grid grid-cols-6 gap-4 p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 font-medium text-gray-700 dark:text-gray-300">
          <div>Nachname</div>
          <div>Vorname</div>
          <div>Rechteprofil</div>
          <div>Qualifikation</div>
          <div>Mandant+Teilmandant</div>
          <div />
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredUsers.map((user) => (
            <div key={user.id} className="grid grid-cols-6 gap-4 p-4 items-center">
              <div className="font-medium text-gray-900 dark:text-gray-50">{user.lastName}</div>
              <div className="text-gray-900 dark:text-gray-50">{user.firstName}</div>
              <div>
                <RechteprofilBadge role={getRechteprofilCode(user.role)} size="md" />
              </div>
              <div>
                <QPill qualification={getQualificationKey(user.primaryQualification)} size="pill" />
              </div>
              <div className="text-gray-900 dark:text-gray-50">
                {getScopeLabel(user.scopeLevel, user.subTenantIds)}
              </div>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => handleResetCodeClick(user)}
                  className="p-2 text-slate-500 hover:text-brand-ink dark:text-slate-400 dark:hover:text-brand-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand-ink rounded min-h-[44px] min-w-[44px]"
                  aria-label="Einmal-Code generieren"
                  title="Passwort-Reset Code generieren"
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
                      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a2 2 0 01-2-2v-2.34c0-1.72.8-3.343 2.17-4.44A6.002 6.002 0 0115 7z"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => handleEditClick(user)}
                  className="p-2 text-slate-500 hover:text-brand-ink dark:text-slate-400 dark:hover:text-brand-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand-ink rounded min-h-[44px] min-w-[44px]"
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
              className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2"
            >
              Rolle
            </label>
            <select
              name="role"
              id="role"
              defaultValue="caregiver"
              className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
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
              + Nutzer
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

      <GenerateResetCodeModal
        isOpen={!!resetCodeUser}
        onClose={() => setResetCodeUser(null)}
        userId={resetCodeUser?.id || ""}
        userName={resetCodeUser ? `${resetCodeUser.firstName} ${resetCodeUser.lastName}` : ""}
      />
    </div>
  );
}
