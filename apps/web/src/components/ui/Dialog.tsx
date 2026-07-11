"use client";

import type React from "react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { BackdropOverlay } from "./BackdropOverlay";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  position?: "center" | "top" | "trigger";
  triggerElement?: React.RefObject<HTMLElement | null>;
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  closeOnBackdrop = true,
  size = "md",
  position = "center",
}) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !isClient) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <BackdropOverlay onClick={closeOnBackdrop ? onClose : undefined} />

      <div
        className={`flex min-h-screen items-center justify-center p-4 ${
          position === "top" ? "items-start pt-12" : ""
        }`}
      >
        <dialog
          open
          className={`relative w-full rounded-xl bg-white dark:bg-gray-900 shadow-2xl m-0 p-0 border-0 ${
            {
              sm: "max-w-sm",
              md: "max-w-md",
              lg: "max-w-lg",
              xl: "max-w-xl",
              "2xl": "max-w-2xl",
            }[size]
          }`}
          aria-labelledby="dialog-title"
          aria-modal="true"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-gray-200 dark:border-gray-700 p-4">
            <h2 id="dialog-title" className="text-h3 font-semibold text-gray-900 dark:text-gray-50">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-full p-1"
              aria-label="Schließen"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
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

Dialog.displayName = "Dialog";
