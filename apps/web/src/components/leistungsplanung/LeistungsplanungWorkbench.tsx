"use client";

import {
  useAddUnverplanteLeistung,
  useLeistungsplanungen,
  useLiveBudget,
  useRemoveUnverplanteLeistung,
  useUnverplanteLeistungen,
  useUpdateUnverplanteLeistung,
} from "@/hooks/useLeistungsplanung";
import { BarChart3, CalendarDays, FileText, ListChecks, ExternalLink } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { CreatePlanModal } from "./CreatePlanModal";
import { EinsatzplanungTab } from "./EinsatzplanungTab";
import { LiveBudgetPanel } from "./LiveBudgetPanel";
import { UnverplanteLeistungenPool } from "./UnverplanteLeistungenPool";
import { getActiveCarePlans } from "@/lib/api/documentation";
import { useQuery } from "@tanstack/react-query";

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useState(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  });

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium shadow-lg">
      {message}
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type WorkbenchTab = "leistungsauswahl" | "einsatzplanung" | "budget" | "kv_vertraege";

const TABS: {
  id: WorkbenchTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "leistungsauswahl", label: "Leistungsauswahl", icon: ListChecks },
  { id: "einsatzplanung", label: "Einsatzplanung", icon: CalendarDays },
  { id: "budget", label: "Budget", icon: BarChart3 },
  { id: "kv_vertraege", label: "KV & Verträge", icon: FileText },
];

// ─── Main Component ────────────────────────────────────────────────────────────

interface LeistungsplanungWorkbenchProps {
  patientId: string;
  bundesland?: string;
}

export function LeistungsplanungWorkbench({
  patientId,
  bundesland = "NRW",
}: LeistungsplanungWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("leistungsauswahl");
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Data: get active plan (first entwurf or freigegeben)
  const { data: planungen } = useLeistungsplanungen(patientId);
  const activePlan = planungen?.[0];
  const planId = activePlan?.id ?? "";

  // Active care plans (Maßnahmenplan-Referenz)
  const { data: activeCarePlans } = useQuery({
    queryKey: ["care-plans", "active", patientId],
    queryFn: () => getActiveCarePlans(patientId),
    enabled: !!patientId,
  });
  const activeCarePlan = activeCarePlans?.[0];

  const handleComingSoon = () => {
    setToast("Funktion kommt bald");
  };

  const handlePlanCreated = () => {
    setShowCreateModal(false);
  };

  // Unverplante leistungen
  const { data: poolLeistungen = [], isLoading: poolLoading } = useUnverplanteLeistungen(
    patientId,
    planId
  );
  const addMutation = useAddUnverplanteLeistung(patientId, planId);
  const removeMutation = useRemoveUnverplanteLeistung(patientId, planId);
  const updateMutation = useUpdateUnverplanteLeistung(patientId, planId);

  // Live budget
  const { data: liveBudget, isLoading: budgetLoading } = useLiveBudget(patientId, planId);

  const handleAdd = async (input: Parameters<typeof addMutation.mutateAsync>[0]) => {
    await addMutation.mutateAsync(input);
  };

  const handleRemove = async (id: string) => {
    await removeMutation.mutateAsync(id);
  };

  const handleUpdateKostentraeger = async (id: string, kostentraeger: any) => {
    await updateMutation.mutateAsync({ id, input: { kostentraeger } });
  };

  if (!activePlan) {
    return (
      <>
        <NoPlanState onCreatePlan={() => setShowCreateModal(true)} />
        <CreatePlanModal
          patientId={patientId}
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handlePlanCreated}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      {/* Plan status bar */}
      <PlanStatusBar plan={activePlan} carePlan={activeCarePlan} onComingSoon={handleComingSoon} />

      {/* Tab navigation */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                isActive ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {activeTab === "leistungsauswahl" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
          <UnverplanteLeistungenPool
            patientId={patientId}
            planId={planId}
            leistungen={poolLeistungen}
            bundesland={bundesland}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onUpdateKostentraeger={handleUpdateKostentraeger}
            onToast={setToast}
            isLoading={poolLoading}
          />
          <LiveBudgetPanel budget={liveBudget} isLoading={budgetLoading} />
        </div>
      )}

      {activeTab === "einsatzplanung" && (
        <div className="space-y-4">
          <EinsatzplanungTab
            patientId={patientId}
            planId={planId}
            poolLeistungen={poolLeistungen}
          />
        </div>
      )}

      {activeTab === "budget" && <LiveBudgetPanel budget={liveBudget} isLoading={budgetLoading} />}

      {activeTab === "kv_vertraege" && (
        <KvVertraegeTab patientId={patientId} planId={planId} onComingSoon={handleComingSoon} />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

// ─── Sub-views ────────────────────────────────────────────────────────────────

function NoPlanState({ onCreatePlan }: { onCreatePlan: () => void }) {
  return (
    <EmptyState
      emptyStateType="first-use"
      icon={ListChecks}
      title="Kein Leistungsplan vorhanden"
      description="Lege einen neuen Leistungsplan an, um Leistungen hinzuzufügen."
      action={{
        label: "+ Plan",
        onClick: onCreatePlan,
      }}
    />
  );
}

function PlanStatusBar({
  plan,
  carePlan,
  onComingSoon,
}: {
  plan: { status: string; validFrom?: string; version?: number };
  carePlan?: { id: string; status: string; validFrom?: string };
  onComingSoon: () => void;
}) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    entwurf: {
      label: "Entwurf",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    freigegeben: {
      label: "Freigegeben",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    in_abrechnung: {
      label: "In Abrechnung",
      className: "bg-[var(--brand-mist)] text-[var(--brand-ink)] border-[var(--brand-mist)]",
    },
  };
  const fallbackCfg: { label: string; className: string } = {
    label: "Entwurf",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  };
  const cfg: { label: string; className: string } =
    statusConfig[plan.status] ?? statusConfig["entwurf"] ?? fallbackCfg;

  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-gray-200">
      <div className="flex items-center gap-3 flex-wrap">
        <span className={`px-2 py-1 rounded-lg text-xs font-semibold border ${cfg.className}`}>
          {cfg.label}
        </span>
        <span className="text-xs text-gray-500">Version {plan.version ?? 1}</span>
        {plan.validFrom && (
          <span className="text-xs text-gray-400">
            ab {new Date(plan.validFrom).toLocaleDateString("de-DE")}
          </span>
        )}
        {carePlan && (
          <a
            href={`/care-plans/${carePlan.id}`}
            className="inline-flex items-center gap-1 text-xs text-purple-600 hover:text-purple-700 font-medium"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="w-3 h-3" />
            Maßnahmenplan: {carePlan.status}
          </a>
        )}
      </div>
      {plan.status === "entwurf" && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onComingSoon}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            Verwerfen
          </button>
          <button
            type="button"
            onClick={onComingSoon}
            className="px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
          >
            Plan freigeben
          </button>
        </div>
      )}
      {plan.status === "freigegeben" && (
        <button
          type="button"
          onClick={onComingSoon}
          className="px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
        >
          + Version
        </button>
      )}
    </div>
  );
}

function KvVertraegeTab({
  patientId,
  planId,
  onComingSoon,
}: {
  patientId: string;
  planId: string;
  onComingSoon: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60">
          <h3 className="text-sm font-semibold text-gray-900">Kostenvoranschlag (KV)</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-10 px-6 gap-3">
          <p className="text-sm text-gray-400">
            Kein KV vorhanden. Plan muss zuerst freigegeben werden.
          </p>
          <button
            type="button"
            onClick={onComingSoon}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-xl transition-colors"
          >
            KV generieren
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60">
          <h3 className="text-sm font-semibold text-gray-900">Pflegevertrag</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-10 px-6 gap-3">
          <p className="text-sm text-gray-400">
            Pflegevertrag kann nach KV-Erstellung erstellt werden.
          </p>
        </div>
      </div>
    </div>
  );
}
