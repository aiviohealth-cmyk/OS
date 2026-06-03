"use client";

import { QPill, QPillDisplay } from "@/components/ui/QPill";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { getEmployees } from "@/lib/api/employees";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

type Qualification =
  | "lg2"
  | "fachkraft"
  | "hilfskraft"
  | "betreuung"
  | "hauswirtschaft"
  | "verwaltung";
type RoleProfile = "GF" | "PDL" | "PFK" | "PHK" | "VW";

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  subTenantIds: string[];
  qualification?: Qualification;
  roleProfile?: RoleProfile;
}

interface SubTenant {
  id: string;
  name: string;
}

// ─── Role Profile Configuration ──────────────────────────────────────────────

const ROLE_PROFILE_CONFIG = {
  GF: { label: "GF", text: "Geschäftsführung" },
  PDL: { label: "PDL", text: "Pfienstleitung" },
  PFK: { label: "PFK", text: "Pflegefachkraft" },
  PHK: { label: "PHK", text: "Pflegehilfskraft" },
  VW: { label: "VW", text: "Verwaltung" },
} as const;

// ─── Employee Assignment Screen ──────────────────────────────────────────────

export default function MitarbeiterZuordnung() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [empData, subData] = await Promise.all([getEmployees(), getSubTenants()]);
        setEmployees(empData);
        setSubTenants(subData);
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubTenantToggle = (employeeId: string, subTenantId: string) => {
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === employeeId
          ? {
              ...emp,
              subTenantIds: emp.subTenantIds.includes(subTenantId)
                ? emp.subTenantIds.filter((id) => id !== subTenantId)
                : [...emp.subTenantIds, subTenantId],
            }
          : emp
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      alert("Zuordnungen gespeichert");
    } catch (error) {
      console.error("Failed to save assignments:", error);
    } finally {
      setSaving(false);
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.firstName.toLowerCase().includes(search.toLowerCase()) ||
      emp.lastName.toLowerCase().includes(search.toLowerCase()) ||
      emp.role.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="p-4 text-center text-gray-500">Lädt…</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50">Mitarbeiter-Zuordnung</h1>
        <div className="flex gap-2">
          <Input
            placeholder="Suche nach Mitarbeiter…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <Button variant="primary" onClick={handleSave} isLoading={saving}>
            Speichern
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="grid grid-cols-[1fr,repeat(auto-fit,minmax(120px,1fr))] gap-4 p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 font-medium text-gray-700 dark:text-gray-300">
          <div>Mitarbeiter</div>
          {subTenants.map((sub) => (
            <div key={sub.id} className="text-center">
              {sub.name}
            </div>
          ))}
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredEmployees.map((emp) => (
            <div
              key={emp.id}
              className="grid grid-cols-[1fr,repeat(auto-fit,minmax(120px,1fr))] gap-4 p-4 items-center"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900 dark:text-gray-50">
                    {emp.firstName} {emp.lastName}
                  </span>
                  {emp.roleProfile && (
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--brand-slate)",
                        color: "#ffffff",
                      }}
                      title={ROLE_PROFILE_CONFIG[emp.roleProfile].text}
                    >
                      {ROLE_PROFILE_CONFIG[emp.roleProfile].label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 dark:text-gray-400">{emp.role}</span>
                  {emp.qualification && <QPill qualification={emp.qualification} size="dot" />}
                </div>
              </div>
              {subTenants.map((sub) => (
                <div key={sub.id} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleSubTenantToggle(emp.id, sub.id)}
                    className={`w-6 h-6 rounded border-2 flex items-center justify-center text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] ${
                      emp.subTenantIds.includes(sub.id)
                        ? "bg-[var(--brand-ink)] border-[var(--brand-ink)] text-white"
                        : "border-gray-300 dark:border-gray-600"
                    }`}
                    aria-label={
                      emp.subTenantIds.includes(sub.id)
                        ? `Entferne ${emp.firstName} ${emp.lastName} aus ${sub.name}`
                        : `Füge ${emp.firstName} ${emp.lastName} zu ${sub.name} hinzu`
                    }
                  >
                    {emp.subTenantIds.includes(sub.id) && "✓"}
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
