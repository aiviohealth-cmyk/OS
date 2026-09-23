"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Info } from "lucide-react";

interface AusfallNummerDialogProps {
  currentNumber: string;
  onClose: () => void;
  onSave: (number: string) => void;
}

export function AusfallNummerDialog({ currentNumber, onClose, onSave }: AusfallNummerDialogProps) {
  const [number, setNumber] = useState(currentNumber);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleBackdropKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  const content = (
    <div className="space-y-4">
      <p className="text-[13px]" style={{ color: "var(--gray-700)" }}>
        Diese Rufnummer übernimmt Anrufe, wenn das Guthaben leer ist oder eine technische Störung
        vorliegt.
      </p>

      <div className="space-y-1.5">
        <label
          htmlFor="ausfall-nummer"
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Ausfall-Nummer
        </label>
        <input
          id="ausfall-nummer"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="+49 ..."
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
        />
      </div>

      <div
        className="flex items-start gap-2.5 rounded-lg p-3"
        style={{ background: "var(--gray-50)", border: "1px solid var(--gray-200)" }}
      >
        <span className="mt-0.5 flex-none" style={{ color: "var(--brand-ink)" }}>
          <Info size={16} />
        </span>
        <p className="text-[12px] leading-[1.45]" style={{ color: "var(--gray-500)" }}>
          Standardmäßig wird die Rufnummer des ersten Users verwendet. Stellen Sie sicher, dass
          diese Nummer rund um die Uhr erreichbar ist.
        </p>
      </div>
    </div>
  );

  const footer = (
    <div className="flex items-center justify-end gap-3 max-md:grid max-md:grid-cols-2 max-md:w-full">
      <button
        type="button"
        onClick={onClose}
        className="h-9 max-md:h-11 rounded-md px-4 text-[13px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)", background: "#FFFFFF" }}
      >
        Abbrechen
      </button>
      <button
        type="button"
        onClick={() => onSave(number)}
        className="h-9 max-md:h-11 rounded-md px-4 text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ background: "var(--brand-ink)" }}
      >
        Speichern
      </button>
    </div>
  );

  if (isMobile) {
    return createPortal(
      <div
        className="fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ausfall-dialog-title"
      >
        <div
          className="fixed inset-0 bg-[#0A0A0F]/40"
          onClick={onClose}
          onKeyDown={handleBackdropKeyDown}
          role="presentation"
          tabIndex={-1}
        />
        <div
          className="fixed inset-0 z-10 flex flex-col bg-white top-8 rounded-t-[20px]"
          style={{ boxShadow: "0 -8px 32px rgba(10,10,15,.16)" }}
        >
          <div
            className="flex items-center justify-between px-5 border-b shrink-0"
            style={{ borderColor: "var(--gray-200)", padding: "12px 20px 28px" }}
          >
            <div
              className="w-9 h-1 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-3"
              style={{
                background: "var(--gray-300)",
                width: "36px",
                height: "4px",
                borderRadius: "2px",
              }}
            />
            <h2
              id="ausfall-dialog-title"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Ausfall-Nummer ändern
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 max-md:min-h-[44px] max-md:min-w-[44px] flex items-center justify-center -mr-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              aria-label="Schließen"
            >
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{content}</div>
          <div
            className="shrink-0 border-t px-5"
            style={{ borderColor: "var(--gray-200)", padding: "12px 20px 28px" }}
          >
            {footer}
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ausfall-dialog-title-desktop"
    >
      <div
        className="fixed inset-0 bg-[#0A0A0F]/40"
        onClick={onClose}
        onKeyDown={handleBackdropKeyDown}
        role="presentation"
        tabIndex={-1}
      />
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative w-full max-w-[480px] bg-white rounded-[16px]"
          style={{ boxShadow: "0 12px 32px rgba(10,10,15,.16)" }}
        >
          <div
            className="flex items-center justify-between border-b"
            style={{ borderColor: "var(--gray-200)", padding: "24px 24px 0" }}
          >
            <h2
              id="ausfall-dialog-title-desktop"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Ausfall-Nummer ändern
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              aria-label="Schließen"
            >
              <X size={20} />
            </button>
          </div>
          <div style={{ padding: "24px" }}>{content}</div>
          <div
            className="border-t"
            style={{ borderColor: "var(--gray-200)", padding: "4px 24px 24px" }}
          >
            {footer}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
