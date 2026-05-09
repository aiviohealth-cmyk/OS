"use client";

import { useSubTenant } from "@/contexts/SubTenantContext";
import { StandortSelector } from "@/components/organismen/StandortSelector";

export default function StandortePage() {
  const { subTenants } = useSubTenant();

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Standorte</h1>
      <div className="mb-4">
        <StandortSelector />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subTenants.map((subTenant) => (
          <div key={subTenant.id} className="border rounded-lg p-4 shadow-sm">
            <h2 className="text-lg font-semibold">{subTenant.name}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{subTenant.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
