"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useSnapshotCompare } from "@/hooks/useSnapshotActions";
import type { PlanSnapshot } from "@/lib/types/planning";
import type { TourDiff, VisitDiff } from "@/lib/api/planning";

interface CompareViewProps {
  draftSnapshot: PlanSnapshot;
  publishedSnapshot: PlanSnapshot;
  isOpen: boolean;
  onClose: () => void;
}

function visitRowClass(status: VisitDiff["diffStatus"]): string {
  switch (status) {
    case "added":
      return "bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-700";
    case "removed":
      return "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-700";
    case "moved":
      return "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-700";
    default:
      return "bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-600";
  }
}

function visitBadgeClass(status: VisitDiff["diffStatus"]): string {
  switch (status) {
    case "added":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
    case "removed":
      return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
    case "moved":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300";
    default:
      return "";
  }
}

function visitBadgeLabel(status: VisitDiff["diffStatus"]): string | null {
  switch (status) {
    case "added":
      return "Neu";
    case "removed":
      return "Entfernt";
    case "moved":
      return "Verschoben";
    default:
      return null;
  }
}

function VisitDiffRow({ visit }: { visit: VisitDiff }) {
  const label = visitBadgeLabel(visit.diffStatus);
  const time = new Date(visit.scheduledAt).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <li
      className={[
        "flex items-start gap-2 rounded-md border p-2.5 text-sm",
        visitRowClass(visit.diffStatus),
      ].join(" ")}
    >
      <span className="mt-0.5 w-10 shrink-0 tabular-nums text-xs text-slate-500 dark:text-slate-400">
        {time}
      </span>
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium text-slate-800 dark:text-slate-100">
          {visit.patientName}
        </span>
        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
          {visit.patientAddress}
        </span>
      </div>
      {label && (
        <span
          className={[
            "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold",
            visitBadgeClass(visit.diffStatus),
          ].join(" ")}
        >
          {label}
        </span>
      )}
    </li>
  );
}

function TourDiffSection({ tour }: { tour: TourDiff }) {
  const changedCount = tour.visits.filter(
    (v) => v.diffStatus !== "unchanged",
  ).length;

  return (
    <section className="mb-4">
      <h3
        className={[
          "mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide",
          changedCount > 0
            ? "text-slate-700 dark:text-slate-300"
            : "text-slate-400 dark:text-slate-500",
        ].join(" ")}
      >
        {tour.nurseName}
        {changedCount > 0 && (
          <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-400">
            {changedCount}
          </span>
        )}
      </h3>
      {tour.visits.length === 0 ? (
        <p className="pl-1 text-xs italic text-slate-400 dark:text-slate-600">
          Keine Einsätze
        </p>
      ) : (
        <ul className="space-y-1.5">
          {tour.visits.map((visit) => (
            <VisitDiffRow key={visit.id} visit={visit} />
          ))}
        </ul>
      )}
    </section>
  );
}

export const CompareView: React.FC<CompareViewProps> = ({
  draftSnapshot,
  publishedSnapshot,
  isOpen,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTab, setActiveTab] = useState<"draft" | "published">("draft");
  const { data, isLoading, error, load } = useSnapshotCompare(
    draftSnapshot.id,
    publishedSnapshot.id,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
      load();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen, load]);

  const totalChanges = data
    ? data.summary.added + data.summary.removed + data.summary.moved
    : null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="compare-dialog-title"
      className="m-auto flex h-[90dvh] w-full max-w-5xl flex-col rounded-xl border-0 bg-slate-50 p-0 shadow-2xl backdrop:bg-black/60 dark:bg-slate-900"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between rounded-t-xl border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 md:px-6">
        <div>
          <h2
            id="compare-dialog-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-50"
          >
            Vergleich: Entwurf vs. Freigegeben
          </h2>
          {data && totalChanges !== null && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {totalChanges === 0 ? (
                "Keine Unterschiede"
              ) : (
                <>
                  {totalChanges} Änderungen ·{" "}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {data.summary.added} neu
                  </span>{" "}
                  ·{" "}
                  <span className="text-red-600 dark:text-red-400">
                    {data.summary.removed} entfernt
                  </span>{" "}
                  ·{" "}
                  <span className="text-amber-600 dark:text-amber-400">
                    {data.summary.moved} verschoben
                  </span>
                </>
              )}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Vergleich schließen"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Mobile tab bar */}
      <div
        role="tablist"
        aria-label="Versionsauswahl"
        className="flex shrink-0 border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 md:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "draft"}
          onClick={() => setActiveTab("draft")}
          className={[
            "flex-1 py-2.5 text-sm font-medium transition-colors",
            activeTab === "draft"
              ? "border-b-2 border-amber-500 text-amber-700 dark:text-amber-300"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
          ].join(" ")}
        >
          Entwurf v{draftSnapshot.versionNumber}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "published"}
          onClick={() => setActiveTab("published")}
          className={[
            "flex-1 py-2.5 text-sm font-medium transition-colors",
            activeTab === "published"
              ? "border-b-2 border-emerald-500 text-emerald-700 dark:text-emerald-300"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
          ].join(" ")}
        >
          Freigegeben v{publishedSnapshot.versionNumber}
        </button>
      </div>

      {/* Content area */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {isLoading ? (
          <div
            className="flex w-full items-center justify-center gap-3 text-sm text-slate-500"
            aria-busy="true"
          >
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-primary-500" />
            Vergleich wird geladen…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex w-full items-center justify-center text-sm text-red-600 dark:text-red-400"
          >
            Fehler beim Laden: {error}
          </div>
        ) : data ? (
          <>
            {/* Draft side */}
            <div
              role="tabpanel"
              aria-label={`Entwurf v${draftSnapshot.versionNumber}`}
              className={[
                "flex-1 overflow-y-auto p-4 md:border-r md:p-5 md:block border-slate-200 dark:border-slate-700",
                activeTab !== "draft" ? "hidden" : "",
              ].join(" ")}
            >
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  Entwurf v{draftSnapshot.versionNumber}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {new Date(draftSnapshot.createdAt).toLocaleDateString(
                    "de-DE",
                  )}
                </span>
              </div>
              {data.draft.tours.length === 0 ? (
                <p className="text-sm italic text-slate-400">
                  Keine Touren im Entwurf
                </p>
              ) : (
                data.draft.tours.map((tour) => (
                  <TourDiffSection key={tour.tourId} tour={tour} />
                ))
              )}
            </div>

            {/* Published side */}
            <div
              role="tabpanel"
              aria-label={`Freigegeben v${publishedSnapshot.versionNumber}`}
              className={[
                "flex-1 overflow-y-auto p-4 md:p-5 md:block",
                activeTab !== "published" ? "hidden" : "",
              ].join(" ")}
            >
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  Freigegeben v{publishedSnapshot.versionNumber}
                </span>
                {publishedSnapshot.publishedAt && (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {new Date(publishedSnapshot.publishedAt).toLocaleDateString(
                      "de-DE",
                    )}
                  </span>
                )}
              </div>
              {data.published.tours.length === 0 ? (
                <p className="text-sm italic text-slate-400">
                  Keine Touren freigegeben
                </p>
              ) : (
                data.published.tours.map((tour) => (
                  <TourDiffSection key={tour.tourId} tour={tour} />
                ))
              )}
            </div>
          </>
        ) : null}
      </div>

      {/* Legend footer */}
      {data && (
        <div className="flex shrink-0 flex-wrap gap-4 rounded-b-xl border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500"
            />
            Neu im Entwurf
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-red-500"
            />
            Aus Freigabe entfernt
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500"
            />
            Tour verschoben
          </span>
        </div>
      )}
    </dialog>
  );
};
