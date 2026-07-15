"use client";

import type { AiFinding } from "@/lib/api/lp-redesign.types";
import { fetchAiOptimize } from "@/lib/api/lp-redesign";
import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { AIButton } from "@/components/ui/AIButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { AlertTriangle, CheckCircle, Info, RefreshCw, Sparkle, X } from "lucide-react";
import { useCallback, useState } from "react";

const SEVERITY_ICONS: Record<AiFinding["severity"], React.ComponentType<{ className?: string }>> = {
  info: Info,
  warning: AlertTriangle,
  error: AlertTriangle,
};

const SEVERITY_COLORS: Record<AiFinding["severity"], string> = {
  info: "text-blue-600 bg-blue-50 border-blue-200",
  warning: "text-amber-600 bg-amber-50 border-amber-200",
  error: "text-red-600 bg-red-50 border-red-200",
};

const SEVERITY_LABELS: Record<AiFinding["severity"], string> = {
  info: "Hinweis",
  warning: "Warnung",
  error: "Kritisch",
};

type PanelState = "idle" | "loading" | "done" | "error";

export function AiOptimierungsPanel({
  patientId,
  versionId,
  onClose,
}: {
  patientId: string;
  versionId: string;
  onClose: () => void;
}) {
  const [state, setState] = useState<PanelState>("idle");
  const [findings, setFindings] = useState<AiFinding[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleAnalyze = useCallback(async () => {
    setState("loading");
    setErrorMessage("");
    try {
      const result = await fetchAiOptimize(patientId, versionId);
      setFindings(result.findings);
      setState("done");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unbekannter Fehler");
      setFindings([]);
      setState("error");
    }
  }, [patientId, versionId]);

  return (
    <div className="fixed inset-0 z-50 flex">
      <BackdropOverlay onClick={onClose} />

      {/* Desktop: right-side drawer */}
      <dialog
        open
        className="
          relative z-10 m-0
          max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[85vh] max-md:rounded-t-2xl max-md:shadow-[0_-8px_40px_rgba(0,0,0,0.15)]
          md:ml-auto md:h-full md:w-full md:max-w-md md:shadow-2xl md:rounded-none
          bg-white flex flex-col border-0
        "
        aria-modal="true"
        aria-labelledby="ai-panel-title"
      >
        {/* Drag handle — mobile-only */}
        <div className="md:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkle className="h-5 w-5 text-[var(--brand-ink)]" />
            <h2 id="ai-panel-title" className="text-lg font-semibold text-gray-900">
              AI-Analyse
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Schließen"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {state === "idle" && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="p-4 rounded-full bg-[var(--surface-warm-2)]">
                <Sparkle className="h-8 w-8 text-[var(--brand-ink)]" />
              </div>
              <p className="text-sm text-gray-500 text-center max-w-xs">
                Lass deinen Leistungsplan von der KI analysieren. Sie prüft auf Überschneidungen,
                ungenutztes Budget und gibt Optimierungsvorschläge.
              </p>
              <AIButton onClick={handleAnalyze} size="md" icon={<Sparkle className="h-4 w-4" />}>
                Analyse starten
              </AIButton>
            </div>
          )}

          {state === "loading" && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Spinner size="lg" />
              <p className="text-sm text-gray-500">Analysiere Leistungsplanung...</p>
            </div>
          )}

          {state === "error" && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <EmptyState
                emptyStateType="error-empty"
                icon={AlertTriangle}
                title="Analyse nicht verfügbar"
                description={
                  errorMessage ||
                  "Die Analyse konnte nicht durchgeführt werden. Bitte versuche es erneut."
                }
                action={{
                  label: "Erneut versuchen",
                  onClick: handleAnalyze,
                }}
              />
            </div>
          )}

          {state === "done" && findings.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full">
              <EmptyState
                emptyStateType="empty-list"
                icon={CheckCircle}
                title="Keine Optimierungspotenziale"
                description="Die KI hat keine Auffälligkeiten im aktuellen Plan gefunden."
              />
              <div className="mt-4">
                <AIButton
                  onClick={handleAnalyze}
                  size="sm"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Erneut analysieren
                </AIButton>
              </div>
            </div>
          )}

          {state === "done" && findings.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {findings.length} {findings.length === 1 ? "Fund" : "Funde"}
                </p>
                <AIButton
                  onClick={handleAnalyze}
                  size="sm"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Erneut analysieren
                </AIButton>
              </div>

              <div className="space-y-3">
                {findings.map((finding, idx) => {
                  const Icon = SEVERITY_ICONS[finding.severity];
                  return (
                    <div
                      key={`${finding.type}-${idx}`}
                      className={`rounded-xl border p-4 ${SEVERITY_COLORS[finding.severity]}`}
                    >
                      <div className="flex items-start gap-2">
                        <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
                              {SEVERITY_LABELS[finding.severity]}
                            </span>
                            <span className="text-xs opacity-50">·</span>
                            <span className="text-xs opacity-70">{finding.type}</span>
                          </div>
                          <h4 className="text-sm font-semibold mb-1">{finding.title}</h4>
                          <p className="text-xs leading-relaxed mb-2">{finding.description}</p>
                          {finding.recommendation && (
                            <div className="text-xs bg-white/60 rounded-lg p-2 mt-2">
                              <span className="font-medium">Empfehlung: </span>
                              {finding.recommendation}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50/60 flex-shrink-0">
          <p className="text-xs text-gray-400 text-center">
            KI-generierte Vorschläge. Ergebnisse vor Umsetzung prüfen.
          </p>
        </div>
      </dialog>
    </div>
  );
}
