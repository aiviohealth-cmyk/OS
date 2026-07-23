"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, Mail, Paperclip } from "lucide-react";
import { sendKimNachricht } from "@/lib/api/kim";
import { toast } from "@/components/ui/Toaster";

const DIENSTKENNUNG_OPTIONS = [
  { value: "", label: "Keine Dienstkennung" },
  { value: "urn:gematik:2022:kim:1.5:abrech", label: "Abrechnung" },
  {
    value: "urn:gematik:2022:kim:1.5:eArztbrief",
    label: "eArztbrief",
  },
  {
    value: "urn:gematik:2022:kim:1.5:kommunikation",
    label: "Kommunikation",
  },
  { value: "sonstige", label: "Sonstige" },
];

interface FormState {
  empfaengerKim: string;
  betreff: string;
  nachrichtBody: string;
  dienstkennung: string;
}

export default function KimComposePage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    empfaengerKim: "",
    betreff: "",
    nachrichtBody: "",
    dienstkennung: "",
  });
  const [sending, setSending] = useState(false);

  const updateField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isValid =
    form.empfaengerKim.trim().length > 0 &&
    form.betreff.trim().length >= 1 &&
    form.betreff.trim().length <= 500 &&
    form.nachrichtBody.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || sending) return;

    try {
      setSending(true);
      await sendKimNachricht({
        empfaengerKim: form.empfaengerKim.trim(),
        betreff: form.betreff.trim(),
        nachrichtBody: form.nachrichtBody.trim(),
        dienstkennung: form.dienstkennung || undefined,
      });
      toast.success("Nachricht gesendet (202 Accepted)");
      router.push("/kim");
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error.status === 503) {
        toast.error("TI-Gateway wird eingerichtet — Versand vorübergehend nicht verfügbar");
      } else {
        toast.error("Nachricht konnte nicht gesendet werden");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Zurück</span>
        </button>
        <h1 className="text-h2 font-bold text-[var(--text-primary)]">Nachricht verfassen</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <Send className="h-5 w-5 text-gray-400" aria-hidden="true" />
          <span className="text-sm font-medium text-gray-500">KIM-Nachricht via TI-Postfach</span>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div>
            <label
              htmlFor="empfaengerKim"
              className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
            >
              Empfänger (KIM-Adresse) *
            </label>
            <input
              id="empfaengerKim"
              type="text"
              value={form.empfaengerKim}
              onChange={(e) => updateField("empfaengerKim", e.target.value)}
              placeholder="praxis@kim.telematik"
              className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-1"
              required
            />
          </div>

          <div>
            <label
              htmlFor="dienstkennung"
              className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
            >
              Dienstkennung
            </label>
            <select
              id="dienstkennung"
              value={form.dienstkennung}
              onChange={(e) => updateField("dienstkennung", e.target.value)}
              className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-1 appearance-none cursor-pointer"
            >
              {DIENSTKENNUNG_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="betreff"
              className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
            >
              Betreff * <span className="text-xs text-gray-400">({form.betreff.length}/500)</span>
            </label>
            <input
              id="betreff"
              type="text"
              value={form.betreff}
              onChange={(e) => updateField("betreff", e.target.value)}
              maxLength={500}
              placeholder="Betreff der Nachricht"
              className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-1"
              required
            />
          </div>

          <div>
            <label
              htmlFor="nachrichtBody"
              className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
            >
              Nachricht *
            </label>
            <textarea
              id="nachrichtBody"
              value={form.nachrichtBody}
              onChange={(e) => updateField("nachrichtBody", e.target.value)}
              rows={8}
              placeholder="Ihre Nachricht..."
              className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-1 resize-y min-h-[120px]"
              required
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
              Anhänge
            </span>
            <p className="text-xs text-gray-400">
              Anhänge werden in einer späteren Version verfügbar sein.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-4 bg-gray-50">
          <button
            type="button"
            onClick={() => router.back()}
            className="min-h-[44px] min-w-[44px] px-4 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            disabled={!isValid || sending}
            className="min-h-[44px] min-w-[44px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[var(--brand-ink)] text-white rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{sending ? "Wird gesendet..." : "Senden"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
