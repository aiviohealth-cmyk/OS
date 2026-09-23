"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, User, Plus, Trash2 } from "lucide-react";

interface EskalationsstufeDialogProps {
  index: number;
  number: string;
  onClose: () => void;
  onSave: (number: string) => void;
  onRemove: () => void;
}

export function EskalationsstufeDialog({
  index,
  number,
  onClose,
  onSave,
  onRemove,
}: EskalationsstufeDialogProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [nummer, setNummer] = useState(number);
  const [nummerTyp, setNummerTyp] = useState("mobil");
  const [wartezeit, setWartezeit] = useState("30");

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleBackdropKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  const content = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Stufe {index + 1} — Mitarbeiter:in
        </span>
        <div className="flex flex-wrap gap-2">
          <span
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-medium"
            style={{ background: "var(--brand-mist)", color: "var(--gray-700)" }}
          >
            <User size={12} />
            Anna Schmidt
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-[12px] font-medium border transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)" }}
          >
            <Plus size={14} /> Mitarbeiter:in
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`eskalation-nummer-${index}`}
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Telefonnummer
        </label>
        <div className="flex gap-2">
          <select
            value={nummerTyp}
            onChange={(e) => setNummerTyp(e.target.value)}
            className="h-9 rounded-md border px-2 text-[13px] outline-none appearance-none bg-white focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)", width: "100px" }}
          >
            <option value="mobil">Mobil</option>
            <option value="festnetz">Festnetz</option>
            <option value="zentrale">Zentrale</option>
          </select>
          <input
            id={`eskalation-nummer-${index}`}
            value={nummer}
            onChange={(e) => setNummer(e.target.value)}
            placeholder="+49 ..."
            className="flex-1 h-9 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`eskalation-wartezeit-${index}`}
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Wartezeit
        </label>
        <select
          id={`eskalation-wartezeit-${index}`}
          value={wartezeit}
          onChange={(e) => setWartezeit(e.target.value)}
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none appearance-none bg-white focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{
            borderColor: "var(--gray-300)",
            color: "var(--brand-ink)",
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%236B7280' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right 10px center",
            paddingRight: "28px",
          }}
        >
          <option value="15">15 Sekunden</option>
          <option value="30">30 Sekunden</option>
          <option value="60">60 Sekunden</option>
          <option value="120">2 Minuten</option>
        </select>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="inline-flex items-center gap-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ color: "var(--gray-500)" }}
      >
        <Trash2 size={14} /> Stufe entfernen
      </button>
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
        onClick={() => onSave(nummer)}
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
        aria-labelledby="eskalation-dialog-title"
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
              id="eskalation-dialog-title"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Eskalationsstufe {index + 1}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 flex items-center justify-center -mr-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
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
      aria-labelledby="eskalation-dialog-title-desktop"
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
          className="relative w-full max-w-[520px] bg-white rounded-[16px]"
          style={{ boxShadow: "0 12px 32px rgba(10,10,15,.16)" }}
        >
          <div
            className="flex items-center justify-between border-b"
            style={{ borderColor: "var(--gray-200)", padding: "24px 24px 0" }}
          >
            <h2
              id="eskalation-dialog-title-desktop"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Eskalationsstufe {index + 1}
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
