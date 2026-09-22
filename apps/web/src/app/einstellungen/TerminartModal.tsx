"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Plus } from "lucide-react";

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
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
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
            Dauer in Minuten
          </label>
          <input
            id="terminart-dauer"
            type="number"
            value={dauer}
            onChange={(e) => setDauer(Number(e.target.value))}
            className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-buchbar"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Buchbar ab Tagen
          </label>
          <input
            id="terminart-buchbar"
            type="number"
            value={buchbarAb}
            onChange={(e) => setBuchbarAb(Number(e.target.value))}
            className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          />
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
          className="w-full rounded-md border p-3 text-[13px] outline-none resize-y min-h-[80px] focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)", borderRadius: "6px" }}
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Kalender
        </span>
        <div className="space-y-2">
          {[
            { value: "team", label: "Team-Kalender" },
            { value: "persoenlich-mira", label: "Persönlich – Mira" },
            { value: "persoenlich-anna", label: "Persönlich – Anna Schmidt" },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-3 cursor-pointer h-9">
              <input
                type="radio"
                name="kalender"
                value={opt.value}
                checked={kalender === opt.value}
                onChange={(e) => setKalender(e.target.value)}
                className="w-4 h-4 accent-[var(--brand-ink)]"
              />
              <span className="text-[13px]" style={{ color: "var(--gray-700)" }}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-puffer-vor"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Puffer vor Termin (Min.)
          </label>
          <input
            id="terminart-puffer-vor"
            type="number"
            value={pufferVor}
            onChange={(e) => setPufferVor(Number(e.target.value))}
            className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="terminart-puffer-nach"
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            Puffer nach Termin (Min.)
          </label>
          <input
            id="terminart-puffer-nach"
            type="number"
            value={pufferNach}
            onChange={(e) => setPufferNach(Number(e.target.value))}
            className="w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          />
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
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none appearance-none bg-white focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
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
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onClose}
        className="h-9 rounded-md px-4 text-[13px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)", background: "#FFFFFF" }}
      >
        Abbrechen
      </button>
      <button
        type="button"
        onClick={handleCreate}
        className="inline-flex items-center gap-1.5 h-9 rounded-md px-4 text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ background: "var(--brand-ink)" }}
      >
        <Plus size={14} /> Anlegen
      </button>
    </div>
  );

  if (isMobile) {
    return createPortal(
      <div className="fixed inset-0 z-50 flex flex-col bg-white max-md:top-8 max-md:rounded-t-[10px]">
        <div
          className="flex items-center justify-between px-4 py-3 border-b shrink-0"
          style={{ borderColor: "var(--gray-200)" }}
        >
          <div
            className="w-9 h-1 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-3"
            style={{ background: "var(--gray-300)", width: "36px", height: "4px" }}
          />
          <h2 className="text-[16px] font-semibold" style={{ color: "var(--brand-ink)" }}>
            Terminart anlegen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center -mr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
            aria-label="Schließen"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{content}</div>
        <div className="shrink-0 border-t px-4 py-3" style={{ borderColor: "var(--gray-200)" }}>
          {footer}
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        onKeyDown={handleBackdropKeyDown}
        role="presentation"
        tabIndex={-1}
      />
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative w-full max-w-[520px] bg-white rounded-[10px]"
          style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
        >
          <div
            className="flex items-center justify-between px-5 py-4 border-b"
            style={{ borderColor: "var(--gray-200)" }}
          >
            <h2 className="text-[16px] font-semibold" style={{ color: "var(--brand-ink)" }}>
              Terminart anlegen
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(10,10,15,0.12)]"
              aria-label="Schließen"
            >
              <X size={20} />
            </button>
          </div>
          <div className="px-5 py-4">{content}</div>
          <div className="px-5 py-4 border-t" style={{ borderColor: "var(--gray-200)" }}>
            {footer}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
