"use client";

import { Badge } from "@/components/atoms/Badge";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { getTenants } from "@/lib/api/tenants";
import { useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Tenant {
  id: string;
  name: string;
}

interface SubTenant {
  id: string;
  name: string;
  status: "draft" | "active" | "inactive";
}

interface TenantWithSubTenants {
  tenant: Tenant;
  subTenants: SubTenant[];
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

// ─── Group Scope View ────────────────────────────────────────────────────────

export default function Gruppenansicht() {
  const [tenantData, setTenantData] = useState<TenantWithSubTenants[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // In a real implementation, we would have an API endpoint for group scope
        // For now, we simulate by fetching all tenants and their sub-tenants
        const tenants = await getTenants();
        const data = await Promise.all(
          tenants.map(async (tenant) => {
            const subTenants = await getSubTenants(); // This would be filtered by tenant in real API
            return { tenant, subTenants };
          })
        );
        setTenantData(data);
      } catch (error) {
        console.error("Failed to load group view data:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="p-4 text-center text-gray-500">Lädt…</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-6">Gruppenansicht</h1>
      {tenantData.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p>Keine Mandanten mit Teilmandanten gefunden.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {tenantData.map(({ tenant, subTenants }) => (
            <div
              key={tenant.id}
              className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                <h2 className="font-semibold text-gray-900 dark:text-gray-50">{tenant.name}</h2>
              </div>
              {subTenants.length === 0 ? (
                <div className="p-4 text-gray-500">Keine Teilmandanten</div>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {subTenants.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-50">{sub.name}</h3>
                      </div>
                      <StatusBadge status={sub.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
