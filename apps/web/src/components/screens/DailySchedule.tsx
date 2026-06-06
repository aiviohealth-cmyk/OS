"use client";

import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useSchedule } from "@/hooks/useSchedule";
import React, { useEffect, useState } from "react";
import { Badge } from "../atoms/Badge";
import { SyncErrorModal } from "../organisms/SyncErrorModal";
import { TourCard } from "../organisms/TourCard";
import { StatusPill } from "../ui/StatusPill";
import { AIButton } from "../ui/AIButton";
import { SegmentedControl } from "../ui/SegmentedControl";
import {
  Sparkles,
  List,
  LayoutGrid,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
} from "../icons/lucide-compat";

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
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [showSyncErrorModal, setShowSyncErrorModal] = useState(false);
  const [isRetrySyncing, setIsRetrySyncing] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [greeting, setGreeting] = useState("");
  const [firstName, setFirstName] = useState("");
  const [weekdayName, setWeekdayName] = useState("");
  const [fullDate, setFullDate] = useState("");

  const todaysTasks = schedule.getTodaysTasks();
  const completedCount = todaysTasks.filter((t) => t.status === "completed").length;
  const totalTime = todaysTasks.reduce((sum, t) => sum + t.duration, 0);

  const handleStartTour = (taskId: string) => {
    schedule.updateTaskStatus(taskId, "in-progress");
    setExpandedTaskId(taskId);
  };

  const handleKITourenplanung = () => {
    // TODO: Implement KI tour planning logic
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
    const now = new Date();
    const hour = now.getHours();
    if (hour >= 5 && hour < 11) {
      setGreeting("Guten Morgen");
    } else if (hour >= 11 && hour < 17) {
      setGreeting("Hallo");
    } else if (hour >= 17 && hour < 22) {
      setGreeting("Guten Abend");
    } else {
      setGreeting("Späte Stunde — danke dir");
    }

    setFirstName("Alex"); // Placeholder from session

    setWeekdayName(now.toLocaleDateString("de-DE", { weekday: "long" }));
    setFullDate(now.toLocaleDateString("de-DE", { day: "numeric", month: "long" }));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Personalized Greeting */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-4 z-10">
        <div className="space-y-3">
          <div className="px-4 pt-4 pb-2">
            <p className="text-[20px] font-semibold text-brand-ink">
              {greeting}, {firstName}.
            </p>
            <p className="text-[13px] text-gray-500">
              {weekdayName}, {fullDate}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-h1 font-bold text-primary-600 dark:text-primary-400">
                Mein Tag <StatusPill status="active" size="sm" />
              </h1>
              <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
                {new Date().toLocaleDateString("de-DE", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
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

          {/* Hero-KPI Card */}
          <div
            className="rounded-xl bg-white dark:bg-slate-800 px-4 py-3 flex items-center gap-4"
            style={{ boxShadow: "var(--elev-2)" }}
          >
            <div className="flex-1">
              <span className="text-[48px] font-bold leading-none text-primary-600 dark:text-primary-400">
                {completedCount}
              </span>
              <p className="text-caption text-slate-500 dark:text-slate-400">
                von {todaysTasks.length} Touren erledigt
              </p>
            </div>
            <div className="text-right">
              <p className="text-body font-semibold text-slate-700 dark:text-slate-200">
                {totalTime} min
              </p>
              <p className="text-caption text-slate-500 dark:text-slate-400">Gesamtzeit</p>
            </div>
            {completedCount > 0 && todaysTasks.length > 0 ? (
              completedCount / todaysTasks.length >= 0.5 ? (
                <TrendingUp className="w-5 h-5 text-[var(--semantic-success,#16a34a)]" />
              ) : (
                <TrendingDown className="w-5 h-5 text-[var(--semantic-warning,#d97706)]" />
              )
            ) : (
              <Minus className="w-5 h-5 text-slate-400" />
            )}
          </div>

          {/* View Toggle */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex gap-3" />

            <SegmentedControl
              aria-label="Ansicht umschalten"
              options={[
                { value: "list", label: "Liste", icon: <List className="w-4 h-4" /> },
                { value: "grid", label: "Karte", icon: <LayoutGrid className="w-4 h-4" /> },
              ]}
              value={viewMode}
              onChange={(v) => setViewMode(v as "list" | "grid")}
            />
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

      {/* Tasks List */}
      <div
        className={`px-4 py-4 ${viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-3"}`}
      >
        {schedule.loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="animate-spin text-brand-ink w-6 h-6" />
          </div>
        ) : todaysTasks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-body text-brand-ink dark:text-brand-ink">
              Keine Touren für diesen Tag eingeplant.
            </p>
          </div>
        ) : (
          todaysTasks.map((task) => (
            <div key={task.id} className="touch-target-aware">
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
