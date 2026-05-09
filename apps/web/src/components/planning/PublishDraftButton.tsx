"use client";

import type React from "react";
import { useRef, useEffect, useState } from "react";
import { usePublishSnapshot } from "@/hooks/useSnapshotActions";
import { planningAPI } from "@/lib/api/planning";
import type { SnapshotCompareResult } from "@/lib/api/planning";
import type { PlanSnapshot } from "@/lib/types/planning";

interface PublishDraftButtonProps {
  snapshot: PlanSnapshot | null;
  publishedSnapshot: PlanSnapshot | null;
  onPublished: (newDraftId: string) => void;
}

export const PublishDraftButton: React.FC<PublishDraftButtonProps> = ({
  snapshot,
  publishedSnapshot,
  onPublished,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [compareData, setCompareData] = useState<SnapshotCompareResult | null>(
    null,
  );
  const [compareLoading, setCompareLoading] = useState(false);
  const { publish, isLoading, error } = usePublishSnapshot();

  const isDraft = snapshot?.status === "draft";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);

  const openDialog = async () => {
    setIsOpen(true);
    setCompareData(null);
    if (snapshot && publishedSnapshot) {
      setCompareLoading(true);
      try {
        setCompareData(
          await planningAPI.compareSnapshots(snapshot.id, publishedSnapshot.id),
        );
      } catch {
        // non-fatal: dialog shows without summary
      } finally {
        setCompareLoading(false);
      }
    }
  };

  const closeDialog = () => {
    setIsOpen(false);
    setCompareData(null);
  };

  const handlePublish = async () => {
    if (!snapshot) return;
    const result = await publish(snapshot.id);
    if (result) {
      closeDialog();
      onPublished(result.newDraftSnapshot.id);
    }
  };

  const totalChanges =
    compareData !== null
      ? compareData.summary.added +
        compareData.summary.removed +
        compareData.summary.moved
      : null;

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        disabled={!isDraft}
        title={isDraft ? undefined : "Nur bei aktivem Entwurf verfügbar"}
        className={[
          "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
          isDraft
            ? "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500"
            : "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600",
        ].join(" ")}
        aria-disabled={!isDraft}
      >
        <svg
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
        <span className="hidden sm:inline">Entwurf freigeben</span>
        <span className="sm:hidden">Freigeben</span>
      </button>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!isLoading) closeDialog();
        }}
        aria-labelledby="publish-dialog-title"
        className="m-auto w-full max-w-md rounded-xl bg-white dark:bg-slate-900 shadow-xl p-0 border-0 backdrop:bg-black/50"
      >
        <div className="p-6">
          <h2
            id="publish-dialog-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-3"
          >
            Entwurf freigeben
          </h2>

          {/* Change summary */}
          {compareLoading ? (
            <div
              className="flex items-center gap-2 py-3 text-sm text-slate-500 dark:text-slate-400"
              aria-busy="true"
            >
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-500" />
              Änderungen werden geladen…
            </div>
          ) : compareData ? (
            <div className="mb-4 space-y-2">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {totalChanges === 0
                  ? "Keine Änderungen gegenüber der letzten Freigabe."
                  : `${totalChanges} Einsatz${totalChanges !== 1 ? "-Änderungen" : "-Änderung"} seit letzter Freigabe:`}
              </p>
              {totalChanges !== null && totalChanges > 0 && (
                <ul className="space-y-1 text-sm">
                  {compareData.summary.added > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                      <span className="text-slate-700 dark:text-slate-300">
                        {compareData.summary.added} neu hinzugekommen
                      </span>
                    </li>
                  )}
                  {compareData.summary.removed > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                      <span className="text-slate-700 dark:text-slate-300">
                        {compareData.summary.removed} entfernt
                      </span>
                    </li>
                  )}
                  {compareData.summary.moved > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
                      <span className="text-slate-700 dark:text-slate-300">
                        {compareData.summary.moved} in andere Tour verschoben
                      </span>
                    </li>
                  )}
                </ul>
              )}
            </div>
          ) : !publishedSnapshot ? (
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Erster Entwurf wird freigegeben.
            </p>
          ) : (
            <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
              Änderungsvorschau nicht verfügbar.
            </p>
          )}

          {/* Warning */}
          <div
            role="note"
            className="mb-5 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
          >
            <svg
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              />
            </svg>
            Die Pfleger-App wird sofort aktualisiert.
          </div>

          {error && (
            <p
              role="alert"
              className="mb-3 text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={closeDialog}
              disabled={isLoading}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              Abbrechen
            </button>
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: dialog confirmation — primary action gets focus per WCAG 2.2
              autoFocus
              onClick={handlePublish}
              disabled={isLoading || compareLoading}
              aria-busy={isLoading}
              className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {isLoading && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
              )}
              Freigeben
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
};
