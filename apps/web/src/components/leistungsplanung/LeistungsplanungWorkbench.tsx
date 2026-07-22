"use client";

import {
  useLeistungsplanungen,
  useLiveBudget,
  useCreateKv,
  useCreatePflegevertrag,
  useUploadSignature,
  useUpdateLpStatus,
} from "@/hooks/useLeistungsplanung";
import { ListChecks, ExternalLink } from "lucide-react";
import { useState, useCallback } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { CreatePlanModal } from "./CreatePlanModal";
import { TimeBlockWorkbench } from "./TimeBlockWorkbench";
import { WorkbenchHeaderBar } from "./WorkbenchHeaderBar";
import { RightSidebar } from "./RightSidebar";
import { KvErstellungsModal } from "./KvErstellungsModal";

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

// ─── Main Component ────────────────────────────────────────────────────────────

interface LeistungsplanungWorkbenchProps {
  patientId: string;
  bundesland?: string;
}

export function LeistungsplanungWorkbench({
  patientId,
  bundesland = "NRW",
}: LeistungsplanungWorkbenchProps) {
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showKvModal, setShowKvModal] = useState(false);

  const { data: planungen } = useLeistungsplanungen(patientId);
  const activePlan = planungen?.[0];
  const planId = activePlan?.id ?? "";

  const kvMutation = useCreateKv(patientId, planId);
  const pflegevertragMutation = useCreatePflegevertrag(patientId, planId);
  const signatureMutation = useUploadSignature(patientId, planId);
  const statusMutation = useUpdateLpStatus(patientId, planId);

  const handleComingSoon = useCallback(() => {
    setToast("Funktion kommt bald");
  }, []);

  const handlePlanCreated = useCallback(() => {
    setShowCreateModal(false);
  }, []);

  const handleKvSuccess = useCallback(() => {
    setToast("KV erfolgreich erstellt");
  }, []);

  const handlePflegevertrag = useCallback(() => {
    pflegevertragMutation.mutate(undefined, {
      onSuccess: () => setToast("Pflegevertrag erstellt"),
      onError: (err) => setToast(err.message || "Fehler beim Erstellen des Pflegevertrags"),
    });
  }, [pflegevertragMutation]);

  const handleSignatureUpload = useCallback(() => {
    signatureMutation.mutate(undefined, {
      onSuccess: () => setToast("Signatur hochgeladen"),
      onError: (err) => setToast(err.message || "Fehler beim Hochladen der Signatur"),
    });
  }, [signatureMutation]);

  const handlePlanFreigeben = useCallback(() => {
    statusMutation.mutate(
      { status: "freigegeben" },
      {
        onSuccess: () => setToast("Plan freigegeben"),
        onError: (err) => setToast(err.message || "Fehler beim Freigeben des Plans"),
      }
    );
  }, [statusMutation]);

  const { data: liveBudget } = useLiveBudget(patientId, planId);

  const signatureStatus = (activePlan as unknown as Record<string, unknown>)?.signatureStatus as
    | string
    | undefined;
  const unterschriftKlient = signatureStatus === "signed" || signatureStatus === "uploaded";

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
      <WorkbenchHeaderBar
        versorgungsbeginn={activePlan.validFrom}
        bearbeiter="Max Mustermann"
        letzteAenderung={new Date().toLocaleString("de-DE")}
        planungFreigegeben={activePlan.status === "freigegeben"}
        unterschriftKlient={unterschriftKlient}
        budgetNutzung={
          liveBudget
            ? {
                used: Object.values(liveBudget).reduce((s, l) => s + l.plannedCents, 0) / 100,
                total: Object.values(liveBudget).reduce((s, l) => s + l.budgetCents, 0) / 100,
                remaining: Object.values(liveBudget).reduce((s, l) => s + l.freeCents, 0) / 100,
              }
            : undefined
        }
      />

      <div className="flex gap-4">
        <div className="flex-1">
          <TimeBlockWorkbench patientId={patientId} planId={planId} bundesland={bundesland} />
        </div>

        <RightSidebar
          patientId={patientId}
          planId={planId}
          versions={[]}
          liveBudget={liveBudget ?? undefined}
          onCreateKv={() => setShowKvModal(true)}
          onAiOptimize={handleComingSoon}
          onCreateVersion={handleComingSoon}
        />
      </div>

      {activePlan.status === "entwurf" && (
        <PlanStatusBar plan={activePlan} onComingSoon={handleComingSoon}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleComingSoon}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={handlePlanFreigeben}
              disabled={statusMutation.isPending}
              className="px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-lg transition-colors"
            >
              {statusMutation.isPending ? "Wird freigegeben..." : "Plan freigeben"}
            </button>
          </div>
        </PlanStatusBar>
      )}

      {/* KV + Pflegevertrag section for freigegeben plans */}
      {activePlan.status === "freigegeben" && (
        <KvVertraegeTab
          patientId={patientId}
          planId={planId}
          onOpenKvModal={() => setShowKvModal(true)}
          onPflegevertrag={handlePflegevertrag}
          onCreatePflegevertragDisabled={!unterschriftKlient || pflegevertragMutation.isPending}
        />
      )}

      <KvErstellungsModal
        isOpen={showKvModal}
        onClose={() => setShowKvModal(false)}
        onSubmit={async (data) => {
          await kvMutation.mutateAsync(data);
          handleKvSuccess();
        }}
        response={kvMutation.data ?? null}
        isSubmitting={kvMutation.isPending}
        error={
          kvMutation.error
            ? kvMutation.error instanceof Error
              ? kvMutation.error.message
              : "Fehler"
            : null
        }
      />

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
  children,
}: {
  plan: { status: string; validFrom?: string; version?: number };
  carePlan?: { id: string; status: string; validFrom?: string };
  onComingSoon: () => void;
  children?: React.ReactNode;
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
      {children ??
        (plan.status === "freigegeben" && (
          <button
            type="button"
            onClick={onComingSoon}
            className="px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
          >
            + Version
          </button>
        ))}
    </div>
  );
}

function KvVertraegeTab({
  patientId,
  planId,
  onOpenKvModal,
  onPflegevertrag,
  onCreatePflegevertragDisabled,
}: {
  patientId: string;
  planId: string;
  onOpenKvModal: () => void;
  onPflegevertrag: () => void;
  onCreatePflegevertragDisabled: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60">
          <h3 className="text-sm font-semibold text-gray-900">Kostenvoranschlag (KV)</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-10 px-6 gap-3">
          <p className="text-sm text-gray-400">KV für freigegebenen Plan erstellen.</p>
          <button
            type="button"
            onClick={onOpenKvModal}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-xl transition-colors"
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
            Pflegevertrag nach KV-Erstellung und Signatur erstellen.
          </p>
          <button
            type="button"
            onClick={onPflegevertrag}
            disabled={onCreatePflegevertragDisabled}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs font-medium rounded-xl transition-colors disabled:cursor-not-allowed"
          >
            Pflegevertrag erstellen
          </button>
        </div>
      </div>
    </div>
  );
}
