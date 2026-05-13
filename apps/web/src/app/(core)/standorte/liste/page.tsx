"use client";

import { useState, useEffect } from "react";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubTenant {
  id: string;
  name: string;
  type: "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";
  description: string | null;
  status: "draft" | "active" | "inactive";
  stats: {
    employees: number;
    patients: number;
    tours: number;
    kvClaims: number;
  };
}

// ─── Status Badge ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: SubTenant["status"] }) {
  const colors = {
    draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    inactive: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };
  const labels = {
    draft: "Entwurf",
    active: "Aktiv",
    inactive: "Inaktiv",
  };

  return (
    <Badge variant="default" className={colors[status]}>
      {labels[status]}
    </Badge>
  );
}

// ─── SubTenant List Item ─────────────────────────────────────────────────────

function SubTenantItem({
  tenant,
  onEdit,
  onDeactivate,
}: {
  tenant: SubTenant;
  onEdit: (id: string) => void;
  onDeactivate: (id: string) => void;
}) {
  return (
    <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
      <div className="flex-1">
        <h3 className="font-medium text-slate-900 dark:text-slate-50">{tenant.name}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {tenant.type === "ambulant"
            ? "Ambulanter Pflegedienst"
            : tenant.type === "wg"
              ? "Wohngemeinschaft"
              : tenant.type === "tagespflege"
                ? "Tagespflege"
                : tenant.type === "intensiv"
                  ? "Intensivpflege"
                  : "Sonstiges"}
        </p>
        {tenant.description && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{tenant.description}</p>
        )}
        <div className="flex flex-wrap gap-2 mt-2">
          <StatusBadge status={tenant.status} />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {tenant.stats.employees} Mitarbeiter, {tenant.stats.patients} Patienten
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => onEdit(tenant.id)}>
          Bearbeiten
        </Button>
        {tenant.status !== "inactive" && (
          <Button variant="danger" size="sm" onClick={() => onDeactivate(tenant.id)}>
            Deaktivieren
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── SubTenant List Screen ───────────────────────────────────────────────────

export default function StandorteListe() {
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const { activeSubTenantId, switchTo } = useSubTenant();

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getSubTenants();
        setSubTenants(data);
      } catch (error) {
        console.error("Failed to load sub-tenants:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCreate = () => {
    // Open bottom sheet for creating a new sub-tenant
    console.log("Open create bottom sheet");
  };

  const handleEdit = (id: string) => {
    // Navigate to edit view or open bottom sheet
    console.log("Edit sub-tenant:", id);
  };

  const handleDeactivate = (id: string) => {
    // Open impact dialog for deactivation
    console.log("Deactivate sub-tenant:", id);
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Teilmandanten</h1>
        <Button onClick={handleCreate}>+ Neuen Teilmandanten anlegen</Button>
      </div>

      {subTenants.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <p>Keine Teilmandanten vorhanden.</p>
          <Button variant="primary" size="sm" className="mt-4" onClick={handleCreate}>
            Ersten Teilmandanten anlegen
          </Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          {subTenants.map((tenant) => (
            <SubTenantItem
              key={tenant.id}
              tenant={tenant}
              onEdit={handleEdit}
              onDeactivate={handleDeactivate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
