"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"

function XIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 4l12 12M16 4L4 16" />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 5v4" />
      <circle cx="8" cy="11" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

interface AusfallNummerDialogProps {
  currentNumber: string
  onClose: () => void
  onSave: (number: string) => void
}

export function AusfallNummerDialog({ currentNumber, onClose, onSave }: AusfallNummerDialogProps) {
  const [number, setNumber] = useState(currentNumber)

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleEscape)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleEscape)
      document.body.style.overflow = ""
    }
  }, [onClose])

  const content = (
    <div className="space-y-4">
      <p className="text-[13px]" style={{ color: "var(--gray-700)" }}>
        Diese Rufnummer übernimmt Anrufe, wenn das Guthaben leer ist oder eine technische Störung vorliegt.
      </p>

      <div className="space-y-1.5">
        <label className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>Ausfall-Nummer</label>
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="+49 ..."
          className="w-full h-9 rounded-md border px-3 text-[13px] outline-none"
          style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)" }}
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-lg p-3" style={{ background: "var(--gray-50)", border: "1px solid var(--gray-200)" }}>
        <span className="mt-0.5 flex-none" style={{ color: "var(--brand-ink)" }}><InfoIcon /></span>
        <p className="text-[12px] leading-[1.45]" style={{ color: "var(--gray-500)" }}>
          Standardmäßig wird die Rufnummer des ersten Users verwendet. Stellen Sie sicher, dass diese Nummer rund um die Uhr erreichbar ist.
        </p>
      </div>
    </div>
  )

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
        onClick={() => onSave(number)}
        className="h-9 rounded-md px-4 text-[13px] font-semibold text-white transition-colors"
        style={{ background: "var(--brand-ink)" }}
      >
        Speichern
      </button>
    </div>
  )

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-[480px] bg-white rounded-[10px]" style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}>
          <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--gray-200)" }}>
            <h2 className="text-[16px] font-semibold" style={{ color: "var(--brand-ink)" }}>Ausfall-Nummer ändern</h2>
            <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#F5F7FA]" aria-label="Schließen">
              <XIcon />
            </button>
          </div>
          <div className="px-5 py-4">
            {content}
          </div>
          <div className="px-5 py-4 border-t" style={{ borderColor: "var(--gray-200)" }}>
            {footer}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
