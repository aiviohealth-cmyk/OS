"use client";

import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useSchedule } from "@/hooks/useSchedule";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import React, { useState, useMemo } from "react";
import { Badge } from "../atoms/Badge";
import { SyncErrorModal } from "../organisms/SyncErrorModal";
import { TourCard } from "../organisms/TourCard";
import { TourCardSkeleton } from "../organisms/TourCardSkeleton";
import { StatusPill } from "../ui/StatusPill";
import { AIButton } from "../ui/AIButton";
import { Loader2 } from "lucide-react";
import { Sparkles, Navigation } from "../icons/lucide-compat";
import { useAuth } from "@/hooks/useAuth";

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
          <div className="text-center">
            <h2 className="text-h2 font-bold text-slate-900 dark:text-slate-50 mb-2">
              Ein Fehler ist aufgetreten
            </h2>
            <p className="text-body text-slate-600 dark:text-slate-400">
              Versuchen Sie, die Seite zu aktualisieren.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const DailySchedule: React.FC = () => {
  const schedule = useSchedule();
  const offlineSync = useOfflineSync();
  const auth = useAuth();
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [showSyncErrorModal, setShowSyncErrorModal] = useState(false);
  const [isRetrySyncing, setIsRetrySyncing] = useState(false);
  const [isPageInAnimating, setIsPageInAnimating] = useState(true);

  const loadingTier = useDelayedLoading(schedule.loading);
  const todaysTasks = schedule.getTodaysTasks();
  const completedCount = todaysTasks.filter((t) => t.status === "completed").length;
  const totalTime = todaysTasks.reduce((sum, t) => sum + t.duration, 0);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) return "Guten Morgen";
    if (hour >= 11 && hour < 17) return "Hallo";
    if (hour >= 17 && hour < 22) return "Guten Abend";
    return "Späte Stunde — danke dir";
  }, []);

  const firstName = auth.user?.firstName || "";

  const handleStartTour = (taskId: string) => {
    schedule.updateTaskStatus(taskId, "in-progress");
    setExpandedTaskId(taskId);
  };

  const handleKITourenplanung = () => {
    console.log("KI-Tourenplanung triggered");
  };

  const handleRetrySyncClick = async () => {
    setIsRetrySyncing(true);
    try {
      await offlineSync.sync();
      setShowSyncErrorModal(false);
    } finally {
      setIsRetrySyncing(false);
    }
  };

  React.useEffect(() => {
    if (offlineSync.error && !showSyncErrorModal) {
      setShowSyncErrorModal(true);
    }
  }, [offlineSync.error, showSyncErrorModal]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsPageInAnimating(false);
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`min-h-screen bg-slate-50 dark:bg-[var(--dark-base)] pb-20 transition-opacity duration-200 ${isPageInAnimating ? "opacity-0" : "opacity-100"}`}
    >
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-[var(--dark-base)] border-b border-slate-200 dark:border-slate-700 px-4 py-4 z-10">
        <div className="space-y-3" style={{ transitionDelay: "40ms" }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[20px] font-semibold text-brand-ink dark:text-[var(--dark-text)]">
                {greeting}, {firstName}.
              </h1>
              <p className="text-[13px] font-normal text-gray-500 dark:text-[var(--dark-text)] mt-1">
                {new Date().toLocaleDateString("de-DE", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <AIButton
              size="sm"
              variant="border"
              onClick={handleKITourenplanung}
              aria-label="KI-Optimierung öffnen"
              className="animate-swing"
            >
              <Sparkles className="w-4 h-4 mr-1" />
              KI-Optimierung
            </AIButton>
          </div>

          {/* Status Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex gap-3">
              <Badge variant="info">
                {completedCount}/{todaysTasks.length} erledigt
              </Badge>
              <Badge variant="default">{totalTime} min Gesamtzeit</Badge>
            </div>

            {/* Offline/Online Status */}
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  offlineSync.isOnline ? "bg-success-500" : "bg-error-500"
                }`}
              />
              <span className="text-caption font-medium">
                {offlineSync.isOnline ? "Online" : "Offline"}
              </span>
              {offlineSync.queuedItems > 0 && (
                <Badge variant="warning">{offlineSync.queuedItems} ausstehend</Badge>
              )}
              {offlineSync.error && <Badge variant="error">⚠ Fehler</Badge>}
            </div>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      {loadingTier === "spinner" && (
        <div className="flex items-center justify-center min-h-[200px] py-8">
          <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" />
        </div>
      )}

      {loadingTier === "skeleton" && (
        <div className="px-4 py-4 space-y-3">
          <TourCardSkeleton />
          <TourCardSkeleton />
        </div>
      )}

      {loadingTier === "skeleton-progress" && (
        <div className="px-4 py-4 space-y-3">
          <TourCardSkeleton />
          <TourCardSkeleton />
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Touren werden geladen…</span>
              <span>Bitte warten</span>
            </div>
            <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--brand-ink)] rounded-full animate-pulse"
                style={{ width: "60%" }}
              />
            </div>
          </div>
        </div>
      )}

      {loadingTier === "none" && (
        <div data-density="compact" className="px-4 py-4 space-y-3">
          {todaysTasks.length === 0 ? (
            <div className="empty-state-card max-w-md mx-auto bg-white rounded-xl shadow-[var(--elev-2)] p-8 text-center">
              <Navigation className="w-8 h-8 mx-auto text-brand-ink" />
              <h3 className="mt-3 text-[16px] font-semibold text-brand-ink dark:text-[var(--dark-text)]">
                Heute steht noch keine Tour an.
              </h3>
              <p className="mt-1 text-[13px] text-gray-700 dark:text-[var(--dark-text)]">
                Lege deine erste Tour für diesen Tag an — wir planen die Stationen automatisch.
              </p>
              <button
                type="button"
                className="btn-primary mt-4 bg-brand-ink text-white px-4 py-2 rounded-md font-medium hover:bg-brand-ink/90 dark:hover:bg-brand-ink/80"
              >
                Erste Tour anlegen
              </button>
            </div>
          ) : (
            todaysTasks.map((task, index) => (
              <div
                key={task.id}
                className="touch-target-aware"
                style={{ transitionDelay: `${40 + index * 40}ms` }}
              >
                <TourCard
                  task={task}
                  isSelected={expandedTaskId === task.id}
                  onSelect={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                  onStart={() => handleStartTour(task.id)}
                />

                {/* Expanded Task Details */}
                {expandedTaskId === task.id && task.status === "in-progress" && (
                  <div className="mt-3 p-4 bg-primary-50 dark:bg-primary-950 rounded-md border border-primary-200 dark:border-primary-800">
                    <p className="text-body font-medium text-primary-900 dark:text-primary-100">
                      ⏱ Tour läuft...
                    </p>
                    <p className="text-caption text-primary-700 dark:text-primary-300 mt-1">
                      Tippen Sie auf die Doku-Schaltfläche, um die Pflegeleistung zu dokumentieren
                    </p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating Action Button Placeholder */}
      <div className="fixed bottom-6 right-6">
        <button
          type="button"
          className="
            w-14 h-14 rounded-full bg-primary-500 hover:bg-primary-600
            text-white shadow-lg flex items-center justify-center
            transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300
            touch:active:bg-primary-700
          "
          aria-label="Neuen Termin hinzufügen"
        >
          <span className="text-2xl">+</span>
        </button>
      </div>

      {/* Sync Error Modal */}
      {offlineSync.error && (
        <SyncErrorModal
          isOpen={showSyncErrorModal}
          errorType={offlineSync.error.type}
          errorMessage={offlineSync.error.message}
          itemCount={offlineSync.error.itemCount}
          onRetry={handleRetrySyncClick}
          onCancel={() => {
            setShowSyncErrorModal(false);
            offlineSync.clearError();
          }}
          isRetrying={isRetrySyncing}
        />
      )}
    </div>
  );
};

DailySchedule.displayName = "DailySchedule";

const DailyScheduleWithErrorBoundary: React.FC = () => (
  <ErrorBoundary>
    <DailySchedule />
  </ErrorBoundary>
);

export { DailyScheduleWithErrorBoundary as DailySchedule };
