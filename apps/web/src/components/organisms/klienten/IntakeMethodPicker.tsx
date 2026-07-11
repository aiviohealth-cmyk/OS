"use client";

import type { IntakeMethod } from "./types";
import { BackdropOverlay } from "@/components/ui/BackdropOverlay";

interface MethodCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  disabled?: boolean;
  badge?: string;
}

function MethodCard({ icon, title, subtitle, onClick, disabled, badge }: MethodCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-start gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm active:scale-98 transition-all focus:outline-none focus:ring-2 focus:ring-brand-ink disabled:opacity-40 disabled:cursor-not-allowed text-left"
    >
      <div className="w-12 h-12 rounded-xl bg-brand-mist flex items-center justify-center flex-shrink-0 text-brand-ink dark:text-gray-100">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 text-base">{title}</span>
          {badge && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              {badge}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500 mt-0.5 leading-snug">{subtitle}</p>
      </div>
      <ChevronRightIcon className="w-5 h-5 text-gray-300 flex-shrink-0 mt-0.5" />
    </button>
  );
}

interface IntakeMethodPickerProps {
  onSelect: (method: IntakeMethod) => void;
  onClose: () => void;
  nfcSupported: boolean;
}

export function IntakeMethodPicker({ onSelect, onClose, nfcSupported }: IntakeMethodPickerProps) {
  return (
    <>
      <BackdropOverlay onClick={onClose} className="bg-black/50" />
      <dialog
        open
        className="fixed inset-0 z-50 m-0 flex h-full w-full max-h-none max-w-none flex-col justify-end border-0 bg-transparent p-0"
        onClick={(e) => e.target === e.currentTarget && onClose()}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        aria-label="Klienten anlegen — Methode wählen"
      >
        <div className="bg-gray-50 rounded-t-3xl p-5 pb-8 max-h-[90vh] overflow-y-auto">
          <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-5" aria-hidden="true" />
          <h2 className="text-lg font-bold text-gray-900 mb-1 text-center">Neuer Klient</h2>
          <p className="text-sm text-gray-500 mb-5 text-center">
            Wie möchten Sie die Daten erfassen?
          </p>

          <div className="flex flex-col gap-3">
            <MethodCard
              icon={<PencilIcon className="w-6 h-6" />}
              title="Manuell"
              subtitle="Stammdaten von Hand eingeben"
              onClick={() => onSelect("manuell")}
            />
            <MethodCard
              icon={<NfcIcon className="w-6 h-6" />}
              title="Krankenkassenkarte (NFC)"
              subtitle="Elektronische Gesundheitskarte auflegen"
              onClick={() => onSelect("nfc")}
              disabled={!nfcSupported}
              badge={nfcSupported ? "Verfügbar" : undefined}
            />
            {!nfcSupported && (
              <p className="text-xs text-gray-400 -mt-1 pl-4">
                NFC wird auf diesem Gerät/Browser nicht unterstützt
              </p>
            )}
            <MethodCard
              icon={<QrIcon className="w-6 h-6" />}
              title="Verordnung (QR-Code)"
              subtitle="Muster 10 / 13 / 16 — Diagnosen + Leistungen"
              onClick={() => onSelect("verordnung_qr")}
            />
            <MethodCard
              icon={<PillIcon className="w-6 h-6" />}
              title="Medikationsplan (QR-Code)"
              subtitle="AMTS-Standard — Medikamentenliste + Dosierung"
              onClick={() => onSelect("medikationsplan_qr")}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full py-4 text-gray-500 font-medium rounded-2xl bg-white border border-gray-100 active:scale-98 transition-transform"
          >
            Abbrechen
          </button>
        </div>
      </dialog>
    </>
  );
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function NfcIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36" />
      <path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58" />
      <path d="M12.91 4.1a15.91 15.91 0 0 1 .01 15.8" />
      <path d="M16.37 2a20.16 20.16 0 0 1 0 20" />
    </svg>
  );
}

function QrIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3z" />
      <path d="M17 17h4" />
      <path d="M21 14v4" />
      <path d="M14 17v4" />
    </svg>
  );
}

function PillIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.5 20H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H20a2 2 0 0 1 2 2v3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M18 15v6M15 18h6" />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
