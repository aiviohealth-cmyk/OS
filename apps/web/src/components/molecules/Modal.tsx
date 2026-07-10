"use client";

import type React from "react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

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
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isOpen || !isClient) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click-to-close; ESC handled by dialog focus management */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={closeOnBackdrop ? onClose : undefined}
        role="presentation"
      />

      {/* Modal */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <dialog
          open
          className={`relative w-full bg-white dark:bg-gray-800 rounded-lg shadow-2xl m-0 p-0 border-0 ${
            { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg", xl: "max-w-xl", "2xl": "max-w-2xl" }[
              size
            ]
          }`}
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
    </div>,
    document.body
  );
};

Modal.displayName = "Modal";
