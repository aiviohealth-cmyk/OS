"use client";

import { useRouter } from "next/navigation";
import { useTenant } from "@/contexts/TenantContext";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useEffect } from "react";

// ─── GF Bestätigung Flow ─────────────────────────────────────────────────────
// Redirect to GF confirmation flow if there are draft sub-tenants
// Otherwise, redirect to list view

export default function StandortePage() {
  const router = useRouter();
  const { activeTenantId } = useTenant();
  const { activeSubTenantId } = useSubTenant();

  useEffect(() => {
    const checkDrafts = async () => {
      try {
        const subTenants = await getSubTenants();
        const hasDrafts = subTenants.some((st) => st.status === "draft");
        // Only show GF confirmation on first visit after login
        const hasSeenConfirmation = localStorage.getItem(`gf-confirmation-seen-${activeTenantId}`);
        if (hasDrafts && !hasSeenConfirmation) {
          localStorage.setItem(`gf-confirmation-seen-${activeTenantId}`, "true");
          router.push("/standorte/gf-best%C3%A4tigung");
        } else {
          router.push("/standorte/liste");
        }
      } catch (error) {
        console.error("Failed to check draft sub-tenants:", error);
        router.push("/standorte/liste");
      }
    };
    if (activeTenantId && activeSubTenantId) {
      checkDrafts();
    }
  }, [activeTenantId, activeSubTenantId, router]);

  return <div>Redirecting...</div>;
}
