"use client";

import type React from "react";
<<<<<<< HEAD
import { useState, useRef, useEffect } from "react";
=======
import { useState } from "react";
>>>>>>> develop

interface NewTourDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (nurseName: string, startTime: string) => Promise<void>;
}

export const NewTourDialog: React.FC<NewTourDialogProps> = ({ isOpen, onClose, onCreate }) => {
  const [nurseName, setNurseName] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
<<<<<<< HEAD
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);
=======
>>>>>>> develop

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nurseName.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await onCreate(nurseName.trim(), startTime);
      setNurseName("");
      setStartTime("08:00");
      onClose();
    } catch {
      setError("Tour konnte nicht erstellt werden. Bitte erneut versuchen.");
    } finally {
      setIsSubmitting(false);
    }
  };

<<<<<<< HEAD
  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="new-tour-title"
      className="m-auto w-full max-w-md rounded-xl bg-white dark:bg-slate-900 shadow-xl p-0 border-0 backdrop:bg-black/50"
    >
      <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-4">
        <h2 id="new-tour-title" className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Neue Tour anlegen
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label
            htmlFor="nurseName"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Mitarbeiter/in
          </label>
          <input
            id="nurseName"
            type="text"
            required
            value={nurseName}
            onChange={(e) => setNurseName(e.target.value)}
            placeholder="z.B. Anna Schmidt"
            className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            // biome-ignore lint/a11y/noAutofocus: dialog first-field focus per WCAG 2.2
            autoFocus
          />
        </div>

        <div>
          <label
            htmlFor="startTime"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Tourstart
          </label>
          <input
            id="startTime"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-error-600 dark:text-error-400">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            disabled={!nurseName.trim() || isSubmitting}
            className="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? "Erstellen…" : "Tour erstellen"}
          </button>
        </div>
      </form>
    </dialog>
=======
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      // biome-ignore lint/a11y/useSemanticElements: overlay div for full-screen modal positioning
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-tour-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 shadow-xl">
        <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2
            id="new-tour-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-50"
          >
            Neue Tour anlegen
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="nurseName"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Mitarbeiter/in
            </label>
            <input
              id="nurseName"
              type="text"
              required
              value={nurseName}
              onChange={(e) => setNurseName(e.target.value)}
              placeholder="z.B. Anna Schmidt"
              className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label
              htmlFor="startTime"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Tourstart
            </label>
            <input
              id="startTime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-error-600 dark:text-error-400">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={!nurseName.trim() || isSubmitting}
              className="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? "Erstellen…" : "Tour erstellen"}
            </button>
          </div>
        </form>
      </div>
    </div>
>>>>>>> develop
  );
};
