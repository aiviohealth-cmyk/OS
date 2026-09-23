"use client";

import type { Ticket } from "@/lib/types/tickets";
import { X, Check, ThumbsUp, ThumbsDown } from "lucide-react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

interface CloseTicketDialogProps {
  open: boolean;
  ticket: Ticket;
  onClose: () => void;
  onConfirmClose: (data: { finalNote: string }) => void;
  onRevert: (ticketId: string) => void;
}

export function CloseTicketDialog({
  open,
  ticket,
  onClose,
  onConfirmClose,
  onRevert,
}: CloseTicketDialogProps) {
  const [finalNote, setFinalNote] = useState("");
  const [feedback, setFeedback] = useState<"positive" | "negative" | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [errors, setErrors] = useState<{ finalNote?: string }>({});
  const [done, setDone] = useState(false);
  const [slideOut, setSlideOut] = useState(false);
  const [showRevert, setShowRevert] = useState(false);

  useEffect(() => {
    if (!open) {
      setFinalNote("");
      setFeedback(null);
      setFeedbackText("");
      setErrors({});
      setDone(false);
      setSlideOut(false);
      setShowRevert(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = () => {
    if (!finalNote.trim()) {
      setErrors({ finalNote: "Bitte gib eine Abschlussnotiz ein." });
      return;
    }
    setErrors({});
    onConfirmClose({ finalNote: finalNote.trim() });
    setDone(true);
    setSlideOut(true);
    setShowRevert(true);
    setTimeout(() => setSlideOut(false), 600);
    setTimeout(() => setShowRevert(false), 6000);
  };

  const handleCancel = () => {
    setFinalNote("");
    setFeedback(null);
    setFeedbackText("");
    setErrors({});
    onClose();
  };

  return createPortal(
    <>
      {/* Scrim */}
      <div
        className="fixed inset-0 z-50 bg-[rgba(10,10,15,.4)]"
        onClick={handleCancel}
        aria-hidden="true"
      />

      {/* Desktop Dialog */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 max-md:hidden">
        <div
          className="w-[520px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket abschließen"
        >
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F] leading-tight">
                  Ticket abschließen
                </h2>
                <p className="text-[13px] text-[#6B7280] mt-1">
                  {ticket.number} · {ticket.title}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="w-9 h-9 flex items-center justify-center rounded-[6px] text-[#6B7280] hover:bg-[#F5F7FA] transition-colors shrink-0"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Final Note */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Finale Notiz *
              </label>
              <textarea
                value={finalNote}
                onChange={(e) => {
                  setFinalNote(e.target.value);
                  setErrors({});
                }}
                rows={3}
                placeholder="Wie ist der finale Stand? Was war die Lösung? Aus dieser Notiz kann die KI Wissen generieren."
                className={`w-full px-3 py-2 text-[13px] text-[#374151] placeholder:text-[#9CA3AF] border rounded-[6px] resize-none focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)] ${
                  errors.finalNote
                    ? "border-2 border-[#DC2626]"
                    : "border border-[#D1D5DB] focus:border-[#0A0A0F]"
                }`}
                aria-label="Finale Notiz"
                aria-invalid={!!errors.finalNote}
              />
              {errors.finalNote && (
                <p className="text-[12px] font-medium text-[#DC2626] mt-1">{errors.finalNote}</p>
              )}
            </div>

            {/* Feedback */}
            <div>
              <div className="text-[13px] font-medium text-[#0A0A0F] mb-2">
                Hat Mira das Anliegen richtig verstanden und bearbeitet?
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFeedback("positive")}
                  className={`flex-1 h-7 px-3 text-[12px] font-medium rounded-[6px] flex items-center justify-center gap-1.5 transition-colors ${
                    feedback === "positive"
                      ? "bg-[#0A0A0F] text-white"
                      : "bg-white border border-[#D1D5DB] text-[#374151] hover:bg-[#F5F7FA]"
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Ja, passt
                </button>
                <button
                  type="button"
                  onClick={() => setFeedback("negative")}
                  className={`flex-1 h-7 px-3 text-[12px] font-medium rounded-[6px] flex items-center justify-center gap-1.5 transition-colors ${
                    feedback === "negative"
                      ? "bg-[#0A0A0F] text-white"
                      : "bg-white border border-[#D1D5DB] text-[#374151] hover:bg-[#F5F7FA]"
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  Nein, teilweise falsch
                </button>
              </div>

              {feedback === "negative" && (
                <div className="mt-3">
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    rows={2}
                    placeholder="Was hätte Mira anders machen sollen?"
                    className="w-full px-3 py-2 text-[13px] text-[#374151] placeholder:text-[#9CA3AF] border border-[#D1D5DB] rounded-[6px] resize-none focus:outline-none focus:border-[#0A0A0F]"
                    aria-label="Verbesserungsvorschlag"
                  />
                  <p className="text-[12px] text-[#6B7280] mt-1">
                    Das Feedback fließt in Fachbegriffe, Wissensdatenbank und offene Fragen ein.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="h-9 px-4 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-9 px-4 text-[13px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center gap-1.5 hover:bg-[#1A1A2E] transition-colors"
            >
              <Check className="w-4 h-4" />
              Abschließen
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-50 max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={handleCancel}
          aria-hidden="true"
        />
        <div
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket abschließen"
        >
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          {/* Header */}
          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Ticket abschließen</h2>
                <p className="text-[13px] text-[#6B7280] mt-1">{ticket.number}</p>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="w-9 h-9 flex items-center justify-center rounded-[6px] text-[#6B7280] hover:bg-[#F5F7FA] transition-colors"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <div>
              <textarea
                value={finalNote}
                onChange={(e) => setFinalNote(e.target.value)}
                rows={3}
                placeholder="Wie ist der finale Stand?"
                className="w-full px-3 py-2.5 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] border border-[#D1D5DB] rounded-[6px] resize-none focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
                aria-label="Finale Notiz"
              />
            </div>
            <div>
              <div className="text-[13px] font-medium text-[#0A0A0F] mb-2">
                Hat Mira richtig verstanden?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFeedback("positive")}
                  className={`h-11 text-[14px] font-medium rounded-[6px] flex items-center justify-center gap-2 ${
                    feedback === "positive"
                      ? "bg-[#0A0A0F] text-white"
                      : "bg-white border border-[#D1D5DB] text-[#374151]"
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  Ja, passt
                </button>
                <button
                  type="button"
                  onClick={() => setFeedback("negative")}
                  className={`h-11 text-[14px] font-medium rounded-[6px] flex items-center justify-center gap-2 ${
                    feedback === "negative"
                      ? "bg-[#0A0A0F] text-white"
                      : "bg-white border border-[#D1D5DB] text-[#374151]"
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                  Teilweise falsch
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="h-11 text-[14px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-11 text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5 hover:bg-[#1A1A2E] transition-colors"
            >
              <Check className="w-4 h-4" />
              Abschließen
            </button>
          </div>
        </div>
      </div>

      {/* Revert Toast */}
      {showRevert && (
        <div className="fixed right-6 bottom-[104px] z-50 max-md:left-2 max-md:right-2 max-md:w-auto max-md:bottom-24">
          <div className="flex items-center min-h-[44px] bg-[#0A0A0F] text-white rounded-[8px] px-4 py-2.5 shadow-[0_4px_12px_rgba(10,10,15,.25)] gap-2.5">
            <div className="flex items-center justify-center w-4 h-4 rounded-full bg-white shrink-0">
              <Check className="w-3 h-3 text-[#0A0A0F]" />
            </div>
            <span className="text-[13px] font-medium flex-1">{ticket.number} abgeschlossen</span>
            <button
              type="button"
              onClick={() => {
                onRevert(ticket.id);
                setShowRevert(false);
              }}
              className="text-[13px] font-medium underline hover:no-underline whitespace-nowrap"
            >
              Rückgängig
            </button>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
