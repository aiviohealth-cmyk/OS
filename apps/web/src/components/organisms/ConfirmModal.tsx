import type React from "react";
import { Modal } from "../molecules/Modal";
import { Button } from "../atoms/Button";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "primary" | "danger";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = "Bestätigen",
  cancelText = "Abbrechen",
  variant = "primary",
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      closeOnBackdrop={!isLoading}
      footer={
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={onCancel}
            disabled={isLoading}
            fullWidth
          >
            {cancelText}
          </Button>
          <Button
            variant={variant}
            size="md"
            onClick={onConfirm}
            isLoading={isLoading}
            fullWidth
          >
            {confirmText}
          </Button>
        </div>
      }
    >
      <p className="text-body text-slate-700 dark:text-slate-300">{message}</p>
    </Modal>
  );
};

ConfirmModal.displayName = "ConfirmModal";
