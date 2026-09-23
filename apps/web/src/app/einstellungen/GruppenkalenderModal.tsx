"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Plus, ShieldCheck } from "lucide-react";

interface GruppenkalenderModalProps {
  onClose: () => void;
  onCreated: () => void;
}

const WOCHTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export function GruppenkalenderModal({ onClose, onCreated }: GruppenkalenderModalProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [quelle, setQuelle] = useState<string>("manuel");
  const [name, setName] = useState("");
  const [mitglieder, setMitglieder] = useState<{ id: number; name: string }[]>([
    { id: 1, name: "Anna Schmidt" },
  ]);
  const [nextId, setNextId] = useState(2);
  const [buchbareZeiten, setBuchbareZeiten] = useState<
    Record<number, { aktiv: boolean; von: string; bis: string }>
  >(Object.fromEntries(WOCHTAGE.map((_, i) => [i, { aktiv: i < 5, von: "09:00", bis: "17:00" }])));

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleAddMitglied = () => {
    setMitglieder((prev) => [...prev, { id: nextId, name: "Mitarbeiter:in" }]);
    setNextId((p) => p + 1);
  };

  function updBz(idx: number, patch: Partial<{ aktiv: boolean; von: string; bis: string }>) {
    setBuchbareZeiten((prev) => {
      const next: Record<number, { aktiv: boolean; von: string; bis: string }> = { ...prev };
      next[idx] = { aktiv: false, von: "", bis: "", ...next[idx], ...patch };
      return next;
    });
  }

  const handleCreate = () => {
    onCreated();
  };

  const handleBackdropKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  const optionCards = [
    {
      value: "manuel",
      label: "Manuell",
      beschreibung: "Kalender manuell im Orai care System pflegen",
    },
    {
      value: "google",
      label: "Google Workspace",
      beschreibung: "Mit Google Kalender synchronisieren",
      status: "success" as const,
      statusLabel: "Verbunden",
    },
    {
      value: "microsoft",
      label: "Microsoft 365",
      beschreibung: "Mit Exchange/Outlook Kalender synchronisieren",
    },
    { value: "icloud", label: "Apple iCloud", beschreibung: "Mit Apple Kalender synchronisieren" },
  ];

  const content = (
    <div className="space-y-5">
      <div className="space-y-2">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Woher kommt der Kalender?
        </span>
        <div className="space-y-2">
          {optionCards.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setQuelle(opt.value)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg border text-left transition-colors min-h-[56px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{
                borderColor: quelle === opt.value ? "var(--brand-ink)" : "var(--gray-200)",
                background: quelle === opt.value ? "#F5F7FA" : "transparent",
              }}
            >
              <input
                type="radio"
                name="quelle"
                value={opt.value}
                checked={quelle === opt.value}
                onChange={() => setQuelle(opt.value)}
                className="w-4 h-4 accent-[var(--brand-ink)] flex-none"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium" style={{ color: "var(--brand-ink)" }}>
                    {opt.label}
                  </span>
                  {opt.status && (
                    <span
                      className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-semibold uppercase tracking-wider"
                      style={{ background: "#D1FAE5", color: "#065F46" }}
                    >
                      {opt.statusLabel}
                    </span>
                  )}
                </div>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--gray-500)" }}>
                  {opt.beschreibung}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="gruppenkalender-name"
          className="block text-[13px] font-medium"
          style={{ color: "var(--gray-700)" }}
        >
          Name in Orai care
        </label>
        <input
          id="gruppenkalender-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="z. B. Team-Kalender"
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          required
        />
        <p className="text-[12px]" style={{ color: "var(--gray-500)" }}>
          Nur die Anzeige hier – der Name beim Anbieter bleibt unverändert.
        </p>
      </div>

      <div className="space-y-1.5">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Mitglieder
        </span>
        <div className="flex flex-wrap gap-2">
          {mitglieder.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-medium"
              style={{ background: "var(--brand-mist)", color: "var(--gray-700)" }}
            >
              {m.name}
              <button
                type="button"
                onClick={() => setMitglieder((prev) => prev.filter((x) => x.id !== m.id))}
                className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                aria-label="Entfernen"
              >
                <X size={8} />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={handleAddMitglied}
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-[12px] font-medium border transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)" }}
          >
            <Plus size={14} /> Mitarbeiter:in
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Buchbare Zeiten
        </span>
        <div className="space-y-2">
          {WOCHTAGE.map((tag, i) => (
            <div key={tag} className="grid grid-cols-[1fr_96px_16px_96px_32px] gap-2 items-center">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={buchbareZeiten[i]?.aktiv ?? false}
                  onClick={() => updBz(i, { aktiv: !buchbareZeiten[i]?.aktiv })}
                  className="focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] focus-visible:ring-offset-2 rounded-full"
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    flexShrink: 0,
                    width: "36px",
                    height: "20px",
                    borderRadius: "9999px",
                    border: "none",
                    cursor: "pointer",
                    background: buchbareZeiten[i]?.aktiv
                      ? "var(--toggle-track-on)"
                      : "var(--toggle-track-off)",
                    transition: "background-color 200ms",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      position: "absolute",
                      top: "2px",
                      left: "2px",
                      width: "16px",
                      height: "16px",
                      borderRadius: "9999px",
                      background: "var(--toggle-thumb)",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                      transform: buchbareZeiten[i]?.aktiv ? "translateX(16px)" : "translateX(0)",
                      transition: "transform 200ms",
                    }}
                  />
                </button>
                <span className="text-[13px]" style={{ color: "var(--gray-700)" }}>
                  {tag}
                </span>
              </div>
              {buchbareZeiten[i]?.aktiv ? (
                <input
                  type="time"
                  value={buchbareZeiten[i]?.von ?? "09:00"}
                  onChange={(e) => updBz(i, { von: e.target.value })}
                  className="h-9 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                  style={{
                    borderColor: "var(--gray-300)",
                    color: "var(--brand-ink)",
                    width: "96px",
                  }}
                />
              ) : (
                <span className="text-[13px]" style={{ color: "var(--gray-400)" }}>
                  –
                </span>
              )}
              <span className="text-[13px] text-center" style={{ color: "var(--gray-500)" }}>
                bis
              </span>
              <input
                type="time"
                value={buchbareZeiten[i]?.bis ?? "17:00"}
                onChange={(e) => updBz(i, { bis: e.target.value })}
                className={`h-9 rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] ${buchbareZeiten[i]?.aktiv ? "" : "opacity-0 pointer-events-none"}`}
                style={{
                  borderColor: "var(--gray-300)",
                  color: "var(--brand-ink)",
                  width: "96px",
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-[10px] p-4"
        style={{ background: "var(--gray-50)", border: "1px solid var(--gray-200)" }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-none" style={{ color: "var(--brand-ink)" }}>
            <ShieldCheck size={16} />
          </span>
          <div>
            <p className="text-[13px] font-semibold" style={{ color: "var(--gray-700)" }}>
              Datenschutz-Prinzip
            </p>
            <p className="text-[12px] mt-1 leading-[1.45]" style={{ color: "var(--gray-500)" }}>
              Mira sieht von diesem Kalender ausschließlich Belegzeiten – nie Titel, Teilnehmer oder
              Details.
            </p>
          </div>
        </div>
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
        <Plus size={14} /> Kalender hinzufügen
      </button>
    </div>
  );

  if (isMobile) {
    return createPortal(
      <div
        className="fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gruppenkalender-dialog-title"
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
              id="gruppenkalender-dialog-title"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Gruppenkalender hinzufügen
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
      aria-labelledby="gruppenkalender-dialog-title-desktop"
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
          className="relative w-full max-w-[600px] bg-white rounded-[16px]"
          style={{ boxShadow: "0 12px 32px rgba(10,10,15,.16)" }}
        >
          <div
            className="flex items-center justify-between border-b"
            style={{ borderColor: "var(--gray-200)", padding: "24px 24px 0" }}
          >
            <h2
              id="gruppenkalender-dialog-title-desktop"
              className="text-[18px] font-semibold leading-[1.3]"
              style={{ color: "var(--brand-ink)" }}
            >
              Gruppenkalender hinzufügen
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
          <div className="max-h-[60vh] overflow-y-auto" style={{ padding: "24px" }}>
            {content}
          </div>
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
