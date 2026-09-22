"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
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

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SHARE_LINK);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-black/40" />
      <div className="relative z-10 w-full max-w-[640px] rounded-xl bg-white dark:bg-gray-800 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Empfehlung teilen</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors rounded-full p-1"
            aria-label="Schließen"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {/* Share Link */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Dein persönlicher Empfehlungslink
            </label>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-sm text-gray-600 dark:text-gray-300 truncate select-all">
                {SHARE_LINK}
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="relative shrink-0 px-4 py-2.5 text-sm font-medium text-white bg-brand-ink rounded-lg hover:bg-brand-slate transition-colors min-h-[44px]"
                aria-label="Link kopieren"
              >
                {copied ? "Kopiert" : "Kopieren"}
              </button>
            </div>
            {copied && (
              <span className="inline-flex mt-2 items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full border border-green-200">
                <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                Link kopiert
              </span>
            )}
          </div>

          {/* Channel Selection */}
          <fieldset>
            <legend className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Teilen über
            </legend>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((channel) => (
                <button
                  key={channel.id}
                  type="button"
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
                  aria-label={`Über ${channel.label} teilen`}
                >
                  <span className="text-gray-500 dark:text-gray-400 shrink-0">{channel.icon}</span>
                  {channel.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Tonalität */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Tonalität
            </label>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => setTone("informal")}
                className={[
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  tone === "informal"
                    ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200",
                ].join(" ")}
              >
                Informell
              </button>
              <button
                type="button"
                onClick={() => setTone("formal")}
                className={[
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  tone === "formal"
                    ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200",
                ].join(" ")}
              >
                Formell
              </button>
            </div>
          </div>

          {/* Editable Text */}
          <div>
            <label
              htmlFor="share-message"
              className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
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
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-ink focus:border-brand-ink resize-none transition-colors"
              placeholder="Deine Nachricht..."
            />
            <div className="flex justify-end mt-1">
              <span
                className={`text-xs ${
                  charCount >= maxChars
                    ? "text-[var(--color-danger)]"
                    : charCount >= maxChars * 0.9
                      ? "text-[var(--color-warning)]"
                      : "text-gray-400"
                }`}
              >
                {charCount} / {maxChars}
              </span>
            </div>
          </div>

          {/* 2x2 Image Pool */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Bilder auswählen
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PLACEHOLDER_IMAGES.map((url, i) => {
                const isSelected = selectedImages.includes(url);
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => toggleImage(url)}
                    className={[
                      "relative aspect-square rounded-[10px] overflow-hidden border-2 transition-all",
                      isSelected
                        ? "border-brand-ink ring-2 ring-brand-ink/20"
                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500",
                    ].join(" ")}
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
            <p className="mt-1.5 text-xs text-gray-400">
              {selectedImages.length} von {PLACEHOLDER_IMAGES.length} Bildern ausgewählt
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Schließen
          </button>
          <button
            type="button"
            className="px-5 py-2 text-sm font-medium text-white bg-brand-ink rounded-lg hover:bg-brand-slate transition-colors"
          >
            Empfehlung senden
          </button>
        </div>
      </div>
    </div>
  );
}
