"use client";

import { useState, useEffect } from "react";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { useState, useEffect } from "react";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useTenant } from "@/contexts/TenantContext";
import { Select } from "@/components/atoms/Select";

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
        if (!activeSubTenantId && active.length > 0) {
          switchTo(active[0].id);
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
    <Select
      value={activeSubTenantId || ""}
      onValueChange={handleChange}
      className="w-48"
    >
      {subTenants.map((st) => (
        <option key={st.id} value={st.id}>
          {st.name}
        </option>
      ))}
    </Select>
  );
}