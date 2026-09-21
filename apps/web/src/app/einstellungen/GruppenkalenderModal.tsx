"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

function XIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M4 4l12 12M16 4L4 16" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M7 2v10M2 7h10" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M8 1.5l5 2v4c0 3.5-5 6.5-5 6.5s-5-3-5-6.5v-4l5-2z" />
    </svg>
  );
}

interface GruppenkalenderModalProps {
  onClose: () => void;
  onCreated: () => void;
}

const WOCHTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export function GruppenkalenderModal({ onClose, onCreated }: GruppenkalenderModalProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [quelle, setQuelle] = useState<string>("manuel");
  const [name, setName] = useState("");
  const [mitglieder, setMitglieder] = useState<string[]>(["Anna Schmidt"]);
  const [buchbareZeiten, setBuchbareZeiten] = useState<
    Record<number, { aktiv: boolean; von: string; bis: string }>
  >(Object.fromEntries(WOCHTAGE.map((_, i) => [i, { aktiv: i < 5, von: "09:00", bis: "17:00" }])));

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  const handleAddMitglied = () => {
    setMitglieder((prev) => [...prev, "Mitarbeiter:in"]);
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
      {/* Kalender-Quelle */}
      <div className="space-y-2">
        <label className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Woher kommt der Kalender?
        </label>
        <div className="space-y-2">
          {optionCards.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setQuelle(opt.value)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg border text-left transition-colors min-h-[56px]"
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

      {/* Name in Orai care */}
      <div className="space-y-1.5">
        <label className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Name in Orai care
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="z. B. Team-Kalender"
          className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
          required
        />
        <p className="text-[12px]" style={{ color: "var(--gray-500)" }}>
          Nur die Anzeige hier – der Name beim Anbieter bleibt unverändert.
        </p>
      </div>

      {/* Mitglieder */}
      <div className="space-y-1.5">
        <label className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Mitglieder
        </label>
        <div className="flex flex-wrap gap-2">
          {mitglieder.map((m, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-medium"
              style={{ background: "var(--brand-mist)", color: "var(--gray-700)" }}
            >
              {m}
              <button
                onClick={() => setMitglieder((prev) => prev.filter((_, j) => j !== i))}
                className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-gray-200"
                aria-label="Entfernen"
              >
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 8 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="M1 1l6 6M7 1L1 7" />
                </svg>
              </button>
            </span>
          ))}
          <button
            onClick={handleAddMitglied}
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-[12px] font-medium border transition-colors hover:bg-[#F5F7FA]"
            style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)" }}
          >
            <PlusIcon /> Mitarbeiter:in
          </button>
        </div>
      </div>

      {/* Buchbare Zeiten */}
      <div className="space-y-2">
        <label className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          Buchbare Zeiten
        </label>
        <div className="space-y-2">
          {WOCHTAGE.map((tag, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-12 flex-none">
                <div className="flex items-center gap-2">
                  <button
                    role="switch"
                    aria-checked={buchbareZeiten[i]?.aktiv ?? false}
                    onClick={() => updBz(i, { aktiv: !buchbareZeiten[i]?.aktiv })}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 rounded-full"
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
                </div>
              </div>
              <span className="text-[13px] w-[72px]" style={{ color: "var(--gray-700)" }}>
                {tag}
              </span>
              {buchbareZeiten[i]?.aktiv ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={buchbareZeiten[i]?.von ?? "09:00"}
                    onChange={(e) => updBz(i, { von: e.target.value })}
                    className="h-9 rounded-md border px-3 text-[13px] outline-none"
                    style={{
                      borderColor: "var(--gray-300)",
                      color: "var(--brand-ink)",
                      width: "96px",
                    }}
                  />
                  <span className="text-[13px]" style={{ color: "var(--gray-500)" }}>
                    bis
                  </span>
                  <input
                    type="time"
                    value={buchbareZeiten[i]?.bis ?? "17:00"}
                    onChange={(e) => updBz(i, { bis: e.target.value })}
                    className="h-9 rounded-md border px-3 text-[13px] outline-none"
                    style={{
                      borderColor: "var(--gray-300)",
                      color: "var(--brand-ink)",
                      width: "96px",
                    }}
                  />
                </div>
              ) : (
                <span className="text-[13px]" style={{ color: "var(--gray-400)" }}>
                  –
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Datenschutz-Prinzip */}
      <div
        className="rounded-[10px] p-4"
        style={{ background: "var(--gray-50)", border: "1px solid var(--gray-200)" }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-none" style={{ color: "var(--brand-ink)" }}>
            <ShieldIcon />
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
    <div className="flex items-center justify-end gap-3">
      <button
        onClick={onClose}
        className="h-9 rounded-md px-4 text-[13px] font-medium border transition-colors"
        style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)", background: "#FFFFFF" }}
      >
        Abbrechen
      </button>
      <button
        onClick={handleCreate}
        className="inline-flex items-center gap-1.5 h-9 rounded-md px-4 text-[13px] font-semibold text-white transition-colors"
        style={{ background: "var(--brand-ink)" }}
      >
        <PlusIcon /> Kalender hinzufügen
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
            Gruppenkalender
          </h2>
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center -mr-2"
            aria-label="Schließen"
          >
            <XIcon />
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
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative w-full max-w-[600px] bg-white rounded-[10px]"
          style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
        >
          <div
            className="flex items-center justify-between px-5 py-4 border-b"
            style={{ borderColor: "var(--gray-200)" }}
          >
            <h2 className="text-[16px] font-semibold" style={{ color: "var(--brand-ink)" }}>
              Gruppenkalender anlegen
            </h2>
            <button
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#F5F7FA]"
              aria-label="Schließen"
            >
              <XIcon />
            </button>
          </div>
          <div className="px-5 py-4 max-h-[60vh] overflow-y-auto">{content}</div>
          <div className="px-5 py-4 border-t" style={{ borderColor: "var(--gray-200)" }}>
            {footer}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
