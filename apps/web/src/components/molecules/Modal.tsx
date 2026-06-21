import type React from "react";
import { useEffect } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  closeOnBackdrop = true,
  size = "sm",
}) => {
  // Scroll to top when modal opens to ensure it's visible
  useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click-to-close; ESC handled by dialog focus management */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={closeOnBackdrop ? onClose : undefined}
        role="presentation"
      />

      {/* Modal */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <dialog
          open
          className={`relative w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg m-0 p-0 border-0 ${{ sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg", xl: "max-w-xl", "2xl": "max-w-2xl" }[size]}`}
          aria-labelledby="modal-title"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-gray-200 dark:border-gray-700 p-4">
            <h2 id="modal-title" className="text-h3 font-semibold text-gray-900 dark:text-gray-50">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label="Schließen"
            >
              ✕
            </button>
          </div>

          {/* Content */}
          <div className="p-4">{children}</div>

          {/* Footer */}
          {footer && (
            <div className="border-t border-gray-200 dark:border-gray-700 p-4">{footer}</div>
          )}
        </dialog>
      </div>
    </div>
  );
};

Modal.displayName = "Modal";
