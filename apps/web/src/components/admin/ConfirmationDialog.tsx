"use client";

import { useEffect } from "react";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  children?: React.ReactNode;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  onConfirm,
  onCancel,
  confirmLabel = "Bestätigen",
  cancelLabel = "Abbrechen",
  isDestructive = false,
  children,
}: ConfirmationDialogProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onCancel();
      }
    };

    if (open) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop — keyboard dismiss handled via Escape in useEffect */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
        onKeyDown={(e) => e.key === "Enter" && onCancel()}
        aria-hidden="true"
      />

      {/* Dialog */}
      <dialog
        open
        aria-labelledby="dialog-title"
        className="relative z-50 w-full max-w-md bg-white rounded-lg shadow-lg border border-brand-mist mx-4 p-0"
      >
        <div className="p-6">
          <h3 id="dialog-title" className="text-lg font-semibold text-brand-ink mb-2">
            {title}
          </h3>

          <p className="text-brand-slate mb-4">{description}</p>

          {children}

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-brand-ink border border-brand-mist rounded hover:bg-brand-mist transition-colors"
              aria-label={cancelLabel}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`px-4 py-2 rounded transition-colors ${
                isDestructive
                  ? "bg-danger text-white hover:bg-danger/90"
                  : "bg-brand-ink text-white hover:bg-brand-slate"
              }`}
              aria-label={confirmLabel}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
