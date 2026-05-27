"use client";

export const dynamic = "force-dynamic";

import { Button } from "@/components/atoms/Button";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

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
    <div className="max-w-md mx-auto p-8 text-center">
      <p className="text-slate-500">Teilmandant nicht gefunden.</p>
      <Button variant="secondary" className="mt-4" onClick={() => router.push("/standorte/liste")}>
        Zurück zur Liste
      </Button>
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
