"use client";

import { useState, useEffect } from "react";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Button } from "@/components/atoms/Button";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubTenant {
  id: string;
  name: string;
  status: "draft" | "active" | "inactive";
}

// ─── GF Confirmation Flow ────────────────────────────────────────────────────

export default function GfBestaetigungPage() {
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingAll, setConfirmingAll] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        // Only load draft sub-tenants
        const data = await getSubTenants();
        const drafts = data.filter((st) => st.status === "draft");
        setSubTenants(drafts);
      } catch (error) {
        console.error("Failed to load draft sub-tenants:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleConfirm = async (id: string) => {
    try {
      // In real implementation, call API to activate sub-tenant
      // await apiClient.post(`/api/v1/sub-tenants/${id}/activate`);
      setSubTenants((prev) => prev.filter((st) => st.id !== id));
    } catch (error) {
      console.error("Failed to activate sub-tenant:", error);
      // Handle error
    }
  };

  const handleConfirmAll = async () => {
    setConfirmingAll(true);
    try {
      // In real implementation, call API to activate all draft sub-tenants
      // await Promise.all(subTenants.map((st) => apiClient.post(`/api/v1/sub-tenants/${st.id}/activate`)));
      setSubTenants([]);
    } catch (error) {
      console.error("Failed to activate all sub-tenants:", error);
      // Handle error
    } finally {
      setConfirmingAll(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  if (subTenants.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Willkommen bei Aivio Health
        </h1>
        <p className="text-slate-500 mt-2">
          Alle Teilmandanten wurden bestätigt. Sie können nun mit der Nutzung beginnen.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Teilmandanten-Bestätigung
        </h1>
        <p className="text-slate-500 mt-2">
          Bitte bestätigen Sie die folgenden Teilmandanten, um sie aktiv zu schalten.
        </p>
      </div>

      <div className="space-y-4 mb-8">
        {subTenants.map((st) => (
          <div
            key={st.id}
            className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700"
          >
            <span className="font-medium text-slate-900 dark:text-slate-50">{st.name}</span>
            <Button variant="primary" size="sm" onClick={() => handleConfirm(st.id)}>
              Bestätigen
            </Button>
          </div>
        ))}
      </div>

      <div className="text-center">
        <Button variant="primary" onClick={handleConfirmAll} isLoading={confirmingAll}>
          Alle bestätigen
        </Button>
      </div>
    </div>
  );
}
