"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Plus, User, Users } from "lucide-react";

interface TerminartModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function TerminartModal({ onClose, onCreated }: TerminartModalProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [bezeichnung, setBezeichnung] = useState("");
  const [dauer, setDauer] = useState(60);
  const [buchbarAb, setBuchbarAb] = useState(1);
  const [beschreibung, setBeschreibung] = useState("");
  const [kalender, setKalender] = useState("team");
  const [pufferVor, setPufferVor] = useState(30);
  const [pufferNach, setPufferNach] = useState(15);
  const [ort, setOrt] = useState("");

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleCreate = () => {
    onCreated();
  };

  const handleBackdropKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  const content = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="terminart-bezeichnung"
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Bezeichnung
        </label>
        <input
          id="terminart-bezeichnung"
          value={bezeichnung}
          onChange={(e) => setBezeichnung(e.target.value)}
          placeholder="z. B. Erstgespräch Neuaufnahme"
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          required
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-dauer"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Dauer
          </label>
          <div className="flex items-center gap-2">
            <input
              id="terminart-dauer"
              type="number"
              value={dauer}
              onChange={(e) => setDauer(Number(e.target.value))}
              className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
            />
            <span className="text-[13px]" style={{ color: "var(--gray-500)" }}>
              Minuten
            </span>
          </div>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-buchbar"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Buchbar ab
          </label>
          <div className="flex items-center gap-2">
            <input
              id="terminart-buchbar"
              type="number"
              value={buchbarAb}
              onChange={(e) => setBuchbarAb(Number(e.target.value))}
              className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
            />
            <span className="text-[13px]" style={{ color: "var(--gray-500)" }}>
              Tagen
            </span>
          </div>
          <p className="text-[12px]" style={{ color: "var(--gray-500)" }}>
            0 = noch am selben Tag
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="terminart-beschreibung"
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Beschreibung für Mira
        </label>
        <textarea
          id="terminart-beschreibung"
          value={beschreibung}
          onChange={(e) => setBeschreibung(e.target.value)}
          placeholder="Wann ist diese Terminart passend? Was soll Mira vorher fragen?"
          className="w-full rounded-md border p-3 text-[13px] outline-none resize-y min-h-[80px] focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)", borderRadius: "6px" }}
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          In welchen Kalender buchen?
        </span>
        <div className="space-y-2">
          {[
            { value: "team", label: "Team-Kalender", sub: "Alle Teammitglieder", Icon: Users },
            { value: "persoenlich-mira", label: "Persönlich – Mira", sub: "Nur Mira", Icon: User },
            {
              value: "persoenlich-anna",
              label: "Persönlich – Anna Schmidt",
              sub: "Nur Anna Schmidt",
              Icon: User,
            },
          ].map((opt) => {
            const Icon = opt.Icon;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setKalender(opt.value)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                style={{
                  borderColor: kalender === opt.value ? "var(--brand-ink)" : "var(--gray-200)",
                  background: kalender === opt.value ? "#F5F7FA" : "transparent",
                }}
              >
                <span
                  className="flex-none flex items-center justify-center w-[36px] h-[36px] rounded-full"
                  style={{
                    background: kalender === opt.value ? "var(--brand-ink)" : "transparent",
                    border: kalender === opt.value ? "none" : "2px solid var(--gray-300)",
                  }}
                >
                  {kalender === opt.value && <span className="w-3 h-3 rounded-full bg-white" />}
                </span>
                <span className="flex-none" style={{ color: "var(--gray-400)" }}>
                  <Icon size={16} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium" style={{ color: "var(--brand-ink)" }}>
                    {opt.label}
                  </div>
                  <div className="text-[12px]" style={{ color: "var(--gray-500)" }}>
                    {opt.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-puffer-vor"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Puffer davor
          </label>
          <div className="flex items-center gap-2">
            <input
              id="terminart-puffer-vor"
              type="number"
              value={pufferVor}
              onChange={(e) => setPufferVor(Number(e.target.value))}
              className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
            />
            <span className="text-[13px]" style={{ color: "var(--gray-500)" }}>
              Min.
            </span>
          </div>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-puffer-nach"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Puffer danach
          </label>
          <div className="flex items-center gap-2">
            <input
              id="terminart-puffer-nach"
              type="number"
              value={pufferNach}
              onChange={(e) => setPufferNach(Number(e.target.value))}
              className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
            />
            <span className="text-[13px]" style={{ color: "var(--gray-500)" }}>
              Min.
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="terminart-ort"
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Ort
        </label>
        <select
          id="terminart-ort"
          value={ort}
          onChange={(e) => setOrt(e.target.value)}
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
          <option value="">Bitte wählen</option>
          <option value="hausbesuch">Hausbesuch</option>
          <option value="telefonisch">Telefonisch</option>
          <option value="praxis">In der Praxis</option>
          <option value="video">Video</option>
        </select>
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
        onClick={handleCreate}
        className="inline-flex items-center justify-center gap-1.5 h-9 max-md:h-11 rounded-md px-4 text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ background: "var(--brand-ink)" }}
      >
        <Plus size={14} /> Anlegen
      </button>
    </div>
  );

  if (isMobile) {
    return createPortal(
      <div
        className="fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terminart-dialog-title"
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
              id="terminart-dialog-title"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Terminart anlegen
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
      aria-labelledby="terminart-dialog-title-desktop"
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
              id="terminart-dialog-title-desktop"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Terminart anlegen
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
