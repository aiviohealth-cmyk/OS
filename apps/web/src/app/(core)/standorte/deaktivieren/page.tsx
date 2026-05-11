"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Button } from "@/components/atoms/Button";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubTenant {
  id: string;
  name: string;
  status: "draft" | "active" | "inactive";
  stats: {
    employees: number;
    patients: number;
    tours: number;
    kvClaims: number;
  };
}

// ─── Inner component reads search params (must be inside Suspense) ────────────

function DeaktivierenContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subTenantId = searchParams.get("id");

  const [subTenant, setSubTenant] = useState<SubTenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!subTenantId) {
      setLoading(false);
      return;
    }
    getSubTenants()
      .then((data) => {
        const found = data.find((st) => st.id === subTenantId) ?? null;
        setSubTenant(found);
      })
      .catch((err) => console.error("Failed to load sub-tenant:", err))
      .finally(() => setLoading(false));
  }, [subTenantId]);

  const handleConfirm = async () => {
    if (confirmText.toLowerCase().trim() !== "bestätigen" || !subTenant) return;
    setSubmitting(true);
    try {
      // await apiClient.post(`/api/v1/sub-tenants/${subTenant.id}/deactivate`);
      router.push("/standorte/liste");
    } catch (error) {
      console.error("Failed to deactivate sub-tenant:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Lädt…</div>;
  }

  if (!subTenant) {
    return (
      <div className="max-w-md mx-auto p-8 text-center">
        <p className="text-slate-500">Standort nicht gefunden.</p>
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => router.push("/standorte/liste")}
        >
          Zurück zur Liste
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 mb-6">
        Standort deaktivieren
      </h1>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6 space-y-4">
        <p className="text-slate-900 dark:text-slate-50">
          Sie sind dabei, den Standort <strong>{subTenant.name}</strong> zu deaktivieren. Dies hat
          Auswirkungen auf:
        </p>
        <ul className="list-disc list-inside space-y-1 ml-2 text-slate-700 dark:text-slate-300">
          <li>{subTenant.stats.tours} Touren</li>
          <li>{subTenant.stats.patients} Patienten</li>
          <li>{subTenant.stats.kvClaims} KV-Claims</li>
        </ul>
        <p className="text-slate-600 dark:text-slate-400">
          Diese Daten bleiben erhalten, aber der Standort ist nicht mehr aktiv.
        </p>
        <p className="text-sm text-slate-500">
          Um die Deaktivierung zu bestätigen, geben Sie "bestätigen" ein:
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="bestätigen"
        />
        <div className="flex gap-2 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={() => router.push("/standorte/liste")}>
            Abbrechen
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleConfirm}
            disabled={confirmText.toLowerCase().trim() !== "bestätigen"}
            isLoading={submitting}
          >
            Deaktivieren
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Page wraps inner component in Suspense ───────────────────────────────────

export default function StandortDeaktivieren() {
  return (
    <Suspense fallback={<div className="p-4 text-center text-slate-500">Lädt…</div>}>
      <DeaktivierenContent />
    </Suspense>
  );
}
