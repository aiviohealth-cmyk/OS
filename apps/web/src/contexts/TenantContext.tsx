"use client";

import { type Tenant, getTenants, switchTenant } from "@/lib/api/tenants";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, createContext, useCallback, useContext, useEffect, useState } from "react";

const ACTIVE_TENANT_KEY = "active-tenant-id";

interface TenantContextValue {
  tenants: Tenant[];
  activeTenantId: string | null;
  activeTenant: Tenant | null;
  loading: boolean;
  switchTo: (tenantId: string) => Promise<void>;
  refreshTenants: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(ACTIVE_TENANT_KEY);
  });

  useEffect(() => {
    getTenants()
      .then((data) => {
        setTenants(data);
        if (!activeTenantId && data.length > 0 && data[0]) {
          const firstId = data[0].id;
          setActiveTenantId(firstId);
          localStorage.setItem(ACTIVE_TENANT_KEY, firstId);
        }
      })
      .catch(() => {
        // silently fall back to stored state on error
      })
      .finally(() => setLoading(false));
  }, [activeTenantId]);

  const switchTo = useCallback(
    async (tenantId: string) => {
      if (tenantId === activeTenantId) return;
      const result = await switchTenant(tenantId);
      if (result.token) {
        localStorage.setItem("auth-token", result.token);
        document.cookie = `auth-token=${result.token}; path=/; SameSite=Lax; max-age=900`;
      }
      localStorage.setItem(ACTIVE_TENANT_KEY, tenantId);
      setActiveTenantId(tenantId);
      await queryClient.invalidateQueries();
    },
    [activeTenantId, queryClient]
  );

  const refreshTenants = useCallback(async () => {
    const data = await getTenants();
    setTenants(data);
  }, []);

  const activeTenant = tenants.find((t: Tenant) => t.id === activeTenantId) ?? null;

  return (
    <TenantContext.Provider
      value={{ tenants, activeTenantId, activeTenant, loading, switchTo, refreshTenants }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error("useTenant must be used inside TenantProvider");
  return ctx;
}
