"use client";

import { useOfflineSync } from "@/hooks/useOfflineSync";
import type { ScheduleTask } from "@/hooks/useSchedule";
import React, { useState, useEffect } from "react";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { TourAssignmentDementia } from "../dementia/TourAssignmentDementia";

interface TourDetailProps {
  task: ScheduleTask;
  onBack: () => void;
  onDocumentationStart: () => void;
}

interface DementiaSectionProps {
  tourAssignmentId: string;
  clientId: string;
  primaryCaregiverId?: string;
  onDocumentationStart?: () => void;
}

const TourDetail: React.FC<TourDetailProps> = ({ task, onBack, onDocumentationStart }) => {
  const { isOnline } = useOfflineSync();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());
  const [hasCheckedOut, setHasCheckedOut] = useState(false);
  const [showDementiaForm, setShowDementiaForm] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const elapsedDisplaySeconds = elapsedSeconds % 60;

  const mockTasks = [
    { id: "1", title: "Patient begrüßen", completed: false },
    { id: "2", title: "Vitalzeichen prüfen", completed: false },
    { id: "3", title: "Medikation verabreichen", completed: false },
    { id: "4", title: "Wundversorgung", completed: false },
  ];

  const toggleTask = (taskId: string) => {
    setCompletedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  };

  const allTasksComplete = completedTasks.size === mockTasks.length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3 mb-3">
          <button
            type="button"
            onClick={onBack}
            className="text-primary-600 dark:text-primary-400 font-medium hover:opacity-75"
          >
            ← Zurück
          </button>
        </div>

        <div className="space-y-2">
          <h1 className="text-h2 font-bold text-primary-600 dark:text-primary-400">
            {task.patientName}
          </h1>
          <p className="text-caption text-slate-600 dark:text-slate-400">{task.address}</p>

          {/* Timer */}
          <div className="flex items-center gap-3 pt-2">
            <div className="text-h1 font-bold text-primary-600 dark:text-primary-400">
              {elapsedMinutes}:{String(elapsedDisplaySeconds).padStart(2, "0")}
            </div>
            <Badge variant="info">{task.duration} min budgeted</Badge>
            {!isOnline && <Badge variant="warning">📴 Offline</Badge>}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-4">
        {/* Care Type */}
        <Card>
          <CardContent className="py-4">
            <p className="text-caption text-slate-600 dark:text-slate-400 mb-1">Leistungsart</p>
            <p className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              {task.careType}
            </p>
          </CardContent>
        </Card>

        {/* Task Checklist */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold">
              Ablauf ({completedTasks.size}/{mockTasks.length})
            </h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {mockTasks.map((t) => (
              <label
                key={t.id}
                className="flex items-center gap-3 p-3 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={completedTasks.has(t.id)}
                  onChange={() => toggleTask(t.id)}
                  className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span
                  className={`flex-1 text-body ${
                    completedTasks.has(t.id)
                      ? "line-through text-slate-400 dark:text-slate-600"
                      : "text-slate-900 dark:text-slate-50"
                  }`}
                >
                  {t.title}
                </span>
              </label>
            ))}
          </CardContent>
        </Card>

        {/* Notes */}
        {task.notes && (
          <Card>
            <CardHeader>
              <h2 className="text-h3 font-semibold">📋 Notizen</h2>
            </CardHeader>
            <CardContent>
              <p className="text-body text-slate-700 dark:text-slate-300">{task.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Dementia Care Section */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold">🧠 Demenzbetreuung</h2>
          </CardHeader>
          <CardContent>
            {showDementiaForm ? (
              <TourAssignmentDementia
                tourAssignmentId={task.id}
                clientId={task.patientId}
                primaryCaregiverId={undefined}
                onDocumentationStart={() => setShowDementiaForm(false)}
              />
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-gray-600">
                  Dokumentation von Stimmungszustand und besonderen Vorkommnissen für Klienten mit
                  Demenz.
                </p>
                <Button fullWidth variant="primary" onClick={() => setShowDementiaForm(true)}>
                  Demenz-Dokumentation öffnen
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            fullWidth
            variant={allTasksComplete ? "primary" : "secondary"}
            size="lg"
            onClick={onDocumentationStart}
            disabled={!allTasksComplete}
          >
            📝 Dokumentieren
          </Button>

          {!hasCheckedOut && (
            <Button fullWidth variant="ghost" size="lg" onClick={() => setHasCheckedOut(true)}>
              ✓ Check-out
            </Button>
          )}

          {hasCheckedOut && (
            <div className="p-4 bg-success-50 dark:bg-success-950 rounded-md border border-success-200 dark:border-success-800 text-center">
              <p className="text-body font-medium text-success-900 dark:text-success-100">
                ✓ Besuch abgeschlossen
              </p>
              <p className="text-caption text-success-700 dark:text-success-300 mt-1">
                {elapsedMinutes} Minuten aufgewendet
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

TourDetail.displayName = "TourDetail";

class TourDetailErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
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
              Der Besuch konnte nicht geladen werden.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const TourDetailWithErrorBoundary: React.FC<TourDetailProps> = (props) => (
  <TourDetailErrorBoundary>
    <TourDetail {...props} />
  </TourDetailErrorBoundary>
);

export { TourDetailWithErrorBoundary as TourDetail };
