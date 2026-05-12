"use client";

import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";

export default function MandantenPage() {
  const { tenants, activeTenantId } = useTenant();
  const { user } = useAuth();

  const isGForPDL = user && (user.role === ROLES.GF || user.role === ROLES.PDL);

  if (!isGForPDL) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Kein Zugriff</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Diese Seite ist nur für GF/PDL verfügbar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Alle Mandanten</h1>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {tenants.map((tenant) => (
              <div
                key={tenant.id}
                className={`p-4 sm:p-6 flex items-center justify-between ${
                  tenant.id === activeTenantId ? "bg-blue-50 dark:bg-blue-950" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      tenant.id === activeTenantId
                        ? "bg-blue-500"
                        : "bg-slate-300 dark:bg-slate-600"
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{tenant.name}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{tenant.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {tenant.id === activeTenantId ? (
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      Aktiv
                    </span>
                  ) : (
                    <a
                      href={`/api/switch-tenant?tenantId=${tenant.id}`}
                      className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                    >
                      Wechseln
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {tenants.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-600 dark:text-slate-400">Keine Mandanten gefunden.</p>
          </div>
        )}
      </div>
    </div>
  );
}
