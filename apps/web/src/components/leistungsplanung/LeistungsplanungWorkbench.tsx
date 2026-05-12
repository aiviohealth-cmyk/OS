"use client";

import { useState, useMemo } from "react";
import { DraftModeHeader } from "./DraftModeHeader";
import { EinsatzList } from "./EinsatzList";
import { BudgetPanel } from "./BudgetPanel";
import { KvList } from "@/components/kv/KvList";
import { VertragList } from "@/components/kv/VertragList";
import { useEinsaetze, useActivatePlan } from "@/hooks/useEinsaetze";
import { usePflegebudgetSummary, useLeistungsplanungen } from "@/hooks/useLeistungsplanung";

interface LeistungsplanungWorkbenchProps {
  patientId: string;
  tenantId: string;
  bundesland: string;
}

export function LeistungsplanungWorkbench({
  patientId,
  tenantId,
  bundesland,
}: LeistungsplanungWorkbenchProps) {
  const now = new Date();
  const [activePlanId, setActivePlanId] = useState<string | null>(null);

  const { data: leistungsplanungen, isLoading: lpLoading } = useLeistungsplanungen(patientId);
  const { data: budget, isLoading: budgetLoading } = usePflegebudgetSummary(
    patientId,
    now.getFullYear(),
    now.getMonth() + 1
  );

  const activePlan = useMemo(() => {
    if (!leistungsplanungen || leistungsplanungen.length === 0) return null;
    return leistungsplanungen[0];
  }, [leistungsplanungen]);

  const planId = activePlan?.id || activePlanId;
  const rawStatus = activePlan?.status || "draft";
  const status = rawStatus === "draft" ? "draft" : "archived";

  const { data: einsaetze = [], isLoading: einsaetzeLoading } = useEinsaetze(
    patientId,
    planId || ""
  );

  const activateMutation = useActivatePlan(patientId);

  const handleActivate = () => {
    if (planId) {
      activateMutation.mutate(planId);
    }
  };

  const handleDiscard = () => {
    // TODO: Implement discard logic
    console.log("Discard plan", planId);
  };

  const handleCreateNewDraft = () => {
    // TODO: Implement create new draft logic
    console.log("Create new draft");
  };

  const isLoading = lpLoading || budgetLoading || einsaetzeLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-12 h-12 rounded-full bg-gray-100 animate-pulse" />
        <p className="text-sm font-medium text-gray-500">Lade Leistungsplanung...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DraftModeHeader
        planId={planId || ""}
        status={status}
        lastModified={activePlan?.updatedAt}
        validFrom={activePlan?.validFrom}
        onActivate={handleActivate}
        onDiscard={handleDiscard}
        onCreateNewDraft={handleCreateNewDraft}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[65%_35%] gap-6">
        {/* Grid 1: Einsätze */}
        <div className="lg:col-span-1">
          <EinsatzList
            patientId={patientId}
            planId={planId || ""}
            bundesland={bundesland}
            einsaetze={einsaetze}
            isLoading={einsaetzeLoading}
          />
        </div>

        {/* Grid 2: Budgets */}
        <div className="lg:col-span-1">
          <BudgetPanel isLoading={budgetLoading} />
        </div>
      </div>

      {/* Grid 3: Verträge (full width) */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Verträge und Kostenvoranschläge</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Kostenvoranschläge</h4>
            <KvList />
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Pflegeverträge</h4>
            <VertragList />
          </div>
        </div>
      </div>
    </div>
  );
}
