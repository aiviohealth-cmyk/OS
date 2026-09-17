import { useEffect, useRef } from "react";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isSaving?: boolean;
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
  isSaving = false,
  children,
}: ConfirmationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open && !isSaving) {
        onCancel();
      }
    };

    if (open) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
      setTimeout(() => confirmBtnRef.current?.focus(), 50);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onCancel, isSaving]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={isSaving ? undefined : onCancel}
        aria-hidden="true"
      />

      <dialog
        ref={dialogRef}
        open
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="relative z-50 w-full max-w-md bg-white rounded-lg shadow-lg border border-brand-mist mx-4 p-0"
      >
        <div className="p-6">
          <h3
            id="dialog-title"
            className="text-lg font-semibold text-brand-ink mb-2"
          >
            {title}
          </h3>

          <p className="text-brand-slate mb-4">{description}</p>

          {children}

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-brand-ink border border-brand-mist rounded hover:bg-brand-mist transition-colors focus-visible:ring-2 focus-visible:ring-brand-ink disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={cancelLabel}
            >
              {cancelLabel}
            </button>
            <button
              ref={confirmBtnRef}
              type="button"
              onClick={onConfirm}
              disabled={isSaving}
              className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded transition-colors focus-visible:ring-2 focus-visible:ring-brand-ink disabled:opacity-50 disabled:cursor-not-allowed ${
                isDestructive
                  ? "bg-danger text-white hover:bg-danger/90"
                  : "bg-brand-ink text-white hover:bg-brand-slate"
              }`}
              aria-label={confirmLabel}
            >
              {isSaving ? "Wird gespeichert..." : confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
