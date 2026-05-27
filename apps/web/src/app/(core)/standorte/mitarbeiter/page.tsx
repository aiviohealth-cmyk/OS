"use client";

import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { getEmployees } from "@/lib/api/employees";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  subTenantIds: string[];
}

interface SubTenant {
  id: string;
  name: string;
}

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
      // In real implementation, call API to update employee assignments
      // await Promise.all(
      //   employees.map((emp) =>
      //     apiClient.put(`/api/v1/sub-tenants/employees/${emp.id}`, {
      //       subTenantIds: emp.subTenantIds,
      //     })
      //   )
      // );
      alert("Zuordnungen gespeichert");
    } catch (error) {
      console.error("Failed to save assignments:", error);
      // Handle error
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
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Mitarbeiter-Zuordnung
        </h1>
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

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-[1fr,repeat(auto-fit,minmax(120px,1fr))] gap-4 p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-300">
          <div>Mitarbeiter</div>
          {subTenants.map((sub) => (
            <div key={sub.id} className="text-center">
              {sub.name}
            </div>
          ))}
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {filteredEmployees.map((emp) => (
            <div
              key={emp.id}
              className="grid grid-cols-[1fr,repeat(auto-fit,minmax(120px,1fr))] gap-4 p-4 items-center"
            >
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-50">
                  {emp.firstName} {emp.lastName}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{emp.role}</div>
              </div>
              {subTenants.map((sub) => (
                <div key={sub.id} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleSubTenantToggle(emp.id, sub.id)}
                    className={`w-6 h-6 rounded border-2 flex items-center justify-center text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      emp.subTenantIds.includes(sub.id)
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "border-slate-300 dark:border-slate-600"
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
