"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSubTenants, switchSubTenant, type SubTenant } from "@/lib/api/sub-tenants";

const ACTIVE_SUB_TENANT_KEY = "active-sub-tenant-id";

interface SubTenantContextValue {
  subTenants: SubTenant[];
  activeSubTenantId: string | null;
  activeSubTenant: SubTenant | null;
  loading: boolean;
  switchTo: (subTenantId: string) => Promise<void>;
  refreshSubTenants: () => Promise<void>;
}

const SubTenantContext = createContext<SubTenantContextValue | null>(null);

export function SubTenantProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubTenantId, setActiveSubTenantId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(ACTIVE_SUB_TENANT_KEY);
  });

  useEffect(() => {
    getSubTenants()
      .then((data) => {
        setSubTenants(data);
        if (!activeSubTenantId && data.length > 0 && data[0]) {
          const firstId = data[0].id;
          setActiveSubTenantId(firstId);
          localStorage.setItem(ACTIVE_SUB_TENANT_KEY, firstId);
        }
      })
      .catch(() => {
        // silently fall back to stored state on error
      })
      .finally(() => setLoading(false));
  }, [activeSubTenantId]);

  const switchTo = useCallback(
    async (subTenantId: string) => {
      if (subTenantId === activeSubTenantId) return;
      const result = await switchSubTenant(subTenantId);
      if (result.token) {
        localStorage.setItem("auth-token", result.token);
        document.cookie = `auth-token=${result.token}; path=/; SameSite=Lax; max-age=900`;
      }
      localStorage.setItem(ACTIVE_SUB_TENANT_KEY, subTenantId);
      setActiveSubTenantId(subTenantId);
      await queryClient.invalidateQueries();
    },
    [activeSubTenantId, queryClient]
  );

  const refreshSubTenants = useCallback(async () => {
    const data = await getSubTenants();
    setSubTenants(data);
  }, []);

  const activeSubTenant = subTenants.find((t: SubTenant) => t.id === activeSubTenantId) ?? null;

  return (
    <SubTenantContext.Provider
      value={{
        subTenants,
        activeSubTenantId,
        activeSubTenant,
        loading,
        switchTo,
        refreshSubTenants,
      }}
    >
      {children}
    </SubTenantContext.Provider>
  );
}

export function useSubTenant(): SubTenantContextValue {
  const ctx = useContext(SubTenantContext);
  if (!ctx) throw new Error("useSubTenant must be used inside SubTenantProvider");
  return ctx;
}
