import { Modal } from "@/components/molecules/Modal";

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
  return (
    <Modal
      isOpen={open}
      onClose={onCancel}
      title={title}
      size="md"
      footer={
        <div className="flex justify-end gap-3">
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
      }
    >
      <p className="text-brand-slate">{description}</p>
      {children}
    </Modal>
  );
}
