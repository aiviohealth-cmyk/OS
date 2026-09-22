"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useToast } from "@/components/ui/Toaster";
import { X, Mail, MessageSquare, Link, Check } from "lucide-react";
import { useState, useCallback } from "react";

interface ShareRecommendationModalProps {
  open: boolean;
  onClose: () => void;
}

type Tone = "formal" | "informal";

const CHANNELS = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    icon: (
      <>
        {/* svg-lint-allow: WhatsApp brand icon — no lucide equivalent */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </>
    ),
  },
  {
    id: "email",
    label: "E-Mail",
    icon: <Mail size={20} aria-hidden="true" />,
  },
  {
    id: "sms",
    label: "SMS",
    icon: <MessageSquare size={20} aria-hidden="true" />,
  },
  {
    id: "link",
    label: "Link",
    icon: <Link size={20} aria-hidden="true" />,
  },
] as const;

const SHARE_LINK = "https://orai.care/empfehlen?ref=partner";
const DEFAULT_MESSAGE =
  "Ich nutze Orai Care und bin begeistert! Die Plattform macht die Pflegeorganisation deutlich einfacher. Schau doch mal rein:";

const PLACEHOLDER_IMAGES = [
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+1",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+2",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+3",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+4",
];

export function ShareRecommendationModal({ open, onClose }: ShareRecommendationModalProps) {
  const [tone, setTone] = useState<Tone>("informal");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [copied, setCopied] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([...PLACEHOLDER_IMAGES]);
  const toast = useToast();

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SHARE_LINK);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement("input");
      input.value = SHARE_LINK;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, []);

  const toggleImage = (url: string) => {
    setSelectedImages((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const charCount = message.length;
  const maxChars = 3000;

  const handleSend = () => {
    toast.success("Empfehlung wurde gesendet");
    onClose();
  };

  if (!open) return null;

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]";

  const closeButton = `w-[36px] h-[36px] max-md:w-[44px] max-md:h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`;

  const desktopContent = (
    <div className="space-y-5">
      <div>
        <label className="block text-[13px] font-semibold text-brand-ink mb-2">
          Dein persönlicher Empfehlungslink
        </label>
        <div className="flex gap-2">
          <div className="flex-1 flex items-center px-3 h-[36px] max-md:h-[44px] border border-gray-300 rounded-[6px] bg-gray-50 text-[13px] text-gray-500 truncate select-all">
            {SHARE_LINK}
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className={`shrink-0 px-4 h-[36px] max-md:h-[44px] text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors ${focusRing}`}
            aria-label="Link kopieren"
          >
            {copied ? "Kopiert" : "Kopieren"}
          </button>
        </div>
        {copied && (
          <span className="inline-flex mt-2 items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 text-[12px] font-medium rounded-full border border-green-200">
            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            Link kopiert
          </span>
        )}
      </div>

      <fieldset>
        <legend className="block text-[13px] font-semibold text-brand-ink mb-2">Teilen über</legend>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((channel) => (
            <button
              key={channel.id}
              type="button"
              className={`inline-flex items-center gap-2 px-3 h-[36px] max-md:h-[44px] text-[13px] font-medium text-gray-700 border border-gray-200 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`}
              aria-label={`Über ${channel.label} teilen`}
            >
              <span className="text-gray-500 shrink-0">{channel.icon}</span>
              {channel.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="block text-[13px] font-semibold text-brand-ink mb-2">Tonalität</label>
        <div className="inline-flex rounded-[6px] border border-gray-200 p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setTone("informal")}
            className={`rounded-[4px] h-[28px] px-3 text-[13px] font-medium transition-colors ${focusRing} ${
              tone === "informal" ? "bg-brand-ink text-white" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Informell
          </button>
          <button
            type="button"
            onClick={() => setTone("formal")}
            className={`rounded-[4px] h-[28px] px-3 text-[13px] font-medium transition-colors ${focusRing} ${
              tone === "formal" ? "bg-brand-ink text-white" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Formell
          </button>
        </div>
      </div>

      <div>
        <label
          htmlFor="share-message"
          className="block text-[13px] font-semibold text-brand-ink mb-2"
        >
          Nachricht
        </label>
        <textarea
          id="share-message"
          value={message}
          onChange={(e) => {
            if (e.target.value.length <= maxChars) {
              setMessage(e.target.value);
            }
          }}
          rows={4}
          className="w-full min-h-[100px] rounded-[6px] border border-gray-300 bg-white px-3 py-2 text-[13px] text-brand-ink placeholder:text-gray-400 resize-none focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
          placeholder="Deine Nachricht..."
        />
        <div className="flex justify-end mt-1">
          <span
            className={`text-[12px] ${
              charCount >= maxChars
                ? "text-[var(--color-danger)]"
                : charCount >= maxChars * 0.9
                  ? "text-[var(--color-warning)]"
                  : "text-gray-500"
            }`}
          >
            {charCount} / {maxChars}
          </span>
        </div>
      </div>

      <div>
        <label className="block text-[13px] font-semibold text-brand-ink mb-2">
          Bilder auswählen
        </label>
        <div className="grid grid-cols-4 max-md:grid-cols-2 gap-2">
          {PLACEHOLDER_IMAGES.map((url, i) => {
            const isSelected = selectedImages.includes(url);
            return (
              <button
                key={url}
                type="button"
                onClick={() => toggleImage(url)}
                className={`relative aspect-square rounded-[10px] overflow-hidden border-2 transition-all ${focusRing} ${
                  isSelected
                    ? "border-brand-ink ring-2 ring-brand-ink/20"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                aria-label={`Bild ${i + 1} ${isSelected ? "entfernen" : "hinzufügen"}`}
                aria-pressed={isSelected}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Bild ${i + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                {isSelected && (
                  <div className="absolute inset-0 bg-brand-ink/10 flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full bg-brand-ink text-white flex items-center justify-center">
                      <Check size={14} strokeWidth={3} aria-hidden="true" />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[12px] text-gray-500">
          {selectedImages.length} von {PLACEHOLDER_IMAGES.length} Bildern ausgewählt
        </p>
      </div>
    </div>
  );

  const desktopFooter = (
    <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
      <button
        type="button"
        onClick={onClose}
        className={`h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`}
      >
        Schließen
      </button>
      <button
        type="button"
        onClick={handleSend}
        className={`h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors ${focusRing}`}
      >
        Empfehlung senden
      </button>
    </div>
  );

  const mobileFooter = (
    <div className="px-5 py-4 border-t border-gray-200 grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onClose}
        className="h-[44px] text-[14px] font-medium bg-white border border-gray-300 text-gray-700 rounded-[6px]"
      >
        Schließen
      </button>
      <button
        type="button"
        onClick={handleSend}
        className="h-[48px] text-[14px] font-medium bg-brand-ink text-white rounded-[6px]"
      >
        Empfehlung senden
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <div className="fixed inset-0 z-50 items-center justify-center p-4 max-md:hidden flex">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div
          className="relative z-10 w-full max-w-[640px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] max-h-[90vh] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Empfehlung teilen"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
              Empfehlung teilen
            </h2>
            <button type="button" onClick={onClose} className={closeButton} aria-label="Schließen">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="px-6 py-5">{desktopContent}</div>

          {desktopFooter}
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-50 max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={onClose}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
          }}
          aria-hidden="true"
        />
        <div
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Empfehlung teilen"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-brand-ink">Empfehlung teilen</h2>
              <button
                type="button"
                onClick={onClose}
                className="w-[44px] h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">{desktopContent}</div>

          {mobileFooter}
        </div>
      </div>
    </>
  );
}
