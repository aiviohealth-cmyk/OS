"use client";

import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubTenant {
  id: string;
  name: string;
  status: "draft" | "active" | "inactive";
}

// ─── Standort Selector Component ─────────────────────────────────────────────

export default function StandortSelector({
  onSubTenantChange,
}: {
  onSubTenantChange?: (subTenantId: string | null) => void;
}) {
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const { activeSubTenantId, switchTo } = useSubTenant();
  const { activeTenantId } = useTenant();

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getSubTenants();
        // Only show active sub-tenants
        const active = data.filter((st) => st.status === "active");
        setSubTenants(active);
        // If no active sub-tenant is selected, default to first
        const first = active[0];
        if (!activeSubTenantId && first) {
          switchTo(first.id);
        }
      } catch (error) {
        console.error("Failed to load sub-tenants for tenant:", activeTenantId, error);
      } finally {
        setLoading(false);
      }
    };
    if (activeTenantId) {
      load();
    }
  }, [activeSubTenantId, switchTo, activeTenantId]);

  const handleChange = async (value: string) => {
    await switchTo(value);
    if (onSubTenantChange) {
      onSubTenantChange(value);
    }
  };

  if (loading || subTenants.length === 0) {
    return null;
  }

  return (
    <select
      value={activeSubTenantId || ""}
      onChange={(e) => handleChange(e.target.value)}
      className="w-48 px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800"
    >
      {subTenants.map((st) => (
        <option key={st.id} value={st.id}>
          {st.name}
        </option>
      ))}
    </select>
  );
}
