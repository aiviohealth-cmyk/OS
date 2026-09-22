"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { AiStrip } from "@/components/telefonassistenz/AiStrip";
import {
  X,
  Mail,
  MessageSquare,
  Check,
  Copy,
  Shield,
  Repeat,
  Minus,
  Linkedin,
  Facebook,
  Instagram,
} from "lucide-react";
import { useState, useCallback } from "react";

interface ShareRecommendationModalProps {
  open: boolean;
  onClose: () => void;
}

type Tone = "begeistert" | "professionell" | "zahlenfokussiert" | "persoenlich";
type ChannelId = "whatsapp" | "email" | "instagram" | "facebook" | "linkedin";

const TONES: { id: Tone; label: string }[] = [
  { id: "begeistert", label: "Begeistert" },
  { id: "professionell", label: "Professionell" },
  { id: "zahlenfokussiert", label: "Zahlenfokussiert" },
  { id: "persoenlich", label: "Persönlich" },
];

const CHANNELS: { id: ChannelId; label: string; icon: React.ReactNode }[] = [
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
    id: "instagram",
    label: "Instagram",
    icon: <Instagram size={20} aria-hidden="true" />,
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: <Facebook size={20} aria-hidden="true" />,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: <Linkedin size={20} aria-hidden="true" />,
  },
];

const IMAGE_LABELS = [
  "Wochenbilanz als Grafik",
  "Mira nimmt ab – Illustration",
  "Pflegekraft & Klientin",
  "Orai care Wortmarke",
];

const SHARE_LINK = "https://orai.care/empfehlen?ref=partner";
const SHORT_LINK = "orai.care/r/7K2M-9QX4";

const TONE_MESSAGES: Record<Tone, string> = {
  zahlenfokussiert: `Seit März nimmt bei uns eine KI-Telefonassistenz die Anrufe an. Die Zahlen der letzten Woche: 184 Anrufe entgegengenommen, 131 Tickets automatisch erstellt, 412 Gesprächsminuten – das sind rund 226 € Verwaltungszeit, die zurück in die Pflege gehen.

Wer als ambulanter Pflegedienst ähnliche Entlastung sucht: Über unseren Link gibt es 20 % Guthaben auf die erste Aufladung.
${SHORT_LINK}

#Pflege #ambulantePflege #Digitalisierung`,
  begeistert: `Wir haben eine echte Game-Changer-Lösung gefunden! Seit März unterstützt uns eine KI-Telefonassistenz und ich bin total begeistert. 184 Anrufe letzte Woche, 131 Tickets automatisch – das spart uns jeden Tag wertvolle Zeit für die Pflege.

Probiert es selbst aus und sichert euch 20 % extra Guthaben:
${SHORT_LINK}

#Pflege #ambulantePflege #Innovation`,
  professionell: `Seit März 2026 setzen wir eine KI-gestützte Telefonassistenz ein. Die Ergebnisse nach der Einführungsphase: 184 Anrufe pro Woche, 131 automatisch erstellte Tickets, 412 Gesprächsminuten – das entspricht einer Entlastung von rund 226 € Verwaltungszeit pro Woche.

Empfehlen Sie uns weiter – neue Pflegedienste erhalten 20 % Willkommensguthaben:
${SHORT_LINK}

#Pflegemanagement #ambulantePflege #Digitalisierung`,
  persoenlich: `Kennt ihr das? Ständig klingelt das Telefon und die Verwaltung läuft heiß. Bei uns übernimmt das seit März eine KI – und ich könnte nicht zufriedener sein! 184 Anrufe, 131 Tickets, alles automatisch.

Wenn ihr auch mal durchatmen wollt, probiert es aus – 20 % gibt's obendrauf:
${SHORT_LINK}

#Pflege #ambulantePflege`,
};

const DEFAULT_MESSAGE = TONE_MESSAGES.zahlenfokussiert;

const PLACEHOLDER_IMAGES = [
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+1",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+2",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+3",
  "https://placehold.co/200x200/e2e8f0/64748b?text=Bild+4",
];

export function ShareRecommendationModal({ open, onClose }: ShareRecommendationModalProps) {
  const [tone, setTone] = useState<Tone>("zahlenfokussiert");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [showCopiedChip, setShowCopiedChip] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<ChannelId>("linkedin");
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set([0, 1, 2, 3]));

  const handleToneChange = useCallback((newTone: Tone) => {
    setTone(newTone);
    setMessage(TONE_MESSAGES[newTone]);
  }, []);

  const toggleImage = useCallback((index: number) => {
    setSelectedImages((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const handleResetMessage = useCallback(() => {
    setMessage(TONE_MESSAGES[tone]);
  }, [tone]);

  const shortenMessage = useCallback(() => {
    const firstParagraph = message.split("\n\n")[0];
    if (firstParagraph && firstParagraph.length < message.length) {
      setMessage(firstParagraph);
    }
  }, [message]);

  const channelLabel: Record<ChannelId, string> = {
    whatsapp: "Auf WhatsApp teilen",
    email: "Per E-Mail teilen",
    instagram: "Auf Instagram teilen",
    facebook: "Auf Facebook teilen",
    linkedin: "Auf LinkedIn teilen",
  };

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const input = document.createElement("input");
      input.value = message;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setShowCopiedChip(true);
    setTimeout(() => setShowCopiedChip(false), 1200);
  }, [message]);

  const charCount = message.length;
  const maxChars = 3000;

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]";

  if (!open) return null;

  const desktopContent = (
    <>
      {/* KI-Hinweis-Banner */}
      <div className="flex gap-3 p-3 bg-[#F5F0FF] rounded-[10px]">
        <AiStrip />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-brand-ink">
            Ich schreibe den Beitrag für dich.
          </p>
          <p className="text-[12px] text-gray-500 leading-[1.45] mt-0.5">
            Wähle den Ton – ich nutze eure echten Zahlen aus der Telefonassistenz (184 Anrufe, +226
            € gespart letzte Woche). Du kannst jeden Satz ändern.
          </p>
        </div>
      </div>

      {/* Kanäle */}
      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-2">Teilen über</legend>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((channel) => {
            const isChannelActive = selectedChannel === channel.id;
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => setSelectedChannel(channel.id)}
                className={`inline-flex items-center gap-2 h-[36px] max-md:h-[44px] px-3 text-[13px] font-medium rounded-[6px] transition-colors ${focusRing} border ${
                  isChannelActive
                    ? "bg-brand-ink text-white border-brand-ink"
                    : "text-brand-ink border-gray-200 bg-white hover:bg-[#F5F7FA]"
                }`}
                aria-label={`Über ${channel.label} teilen`}
              >
                <span className="shrink-0">{channel.icon}</span>
                {channel.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Tonalität */}
      <div>
        <span className="text-[13px] font-semibold text-brand-ink mb-2 block">Tonalität</span>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {TONES.map((t) => {
            const isActive = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleToneChange(t.id)}
                className={`shrink-0 h-[36px] max-md:h-[44px] px-3 text-[13px] font-medium rounded-[6px] transition-colors ${focusRing} ${
                  isActive
                    ? "bg-brand-ink text-white shadow-sm"
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-[#F5F7FA]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Beitrags-Aktionen */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleResetMessage}
          className={`h-[36px] max-md:h-[44px] px-3 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-[6px] hover:bg-[#F5F7FA] transition-colors flex items-center gap-1.5 ${focusRing}`}
        >
          <Repeat size={14} />
          <span className="max-md:hidden">Neu formulieren</span>
          <span className="md:hidden">Neu</span>
        </button>
        <button
          type="button"
          onClick={shortenMessage}
          className={`h-[36px] max-md:h-[44px] px-3 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-[6px] hover:bg-[#F5F7FA] transition-colors flex items-center gap-1.5 ${focusRing}`}
        >
          <Minus size={14} />
          <span className="max-md:hidden">Kürzer</span>
          <span className="md:hidden">Kürzer</span>
        </button>
      </div>

      {/* Textarea */}
      <div>
        <label
          htmlFor="share-message"
          className="text-[13px] font-semibold text-brand-ink mb-2 block"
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
          className={`w-full h-[36px] max-md:h-[44px] min-h-[100px] px-3 py-2.5 border border-gray-300 rounded-[6px] text-[13px] text-brand-ink bg-white placeholder-gray-400 resize-none transition-colors ${focusRing} focus:border-brand-ink`}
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

      {/* 2x2 Bildpool */}
      <div>
        <span className="text-[13px] font-semibold text-brand-ink mb-2 block">
          Bilder auswählen
        </span>
        <div className="grid grid-cols-4 gap-2">
          {PLACEHOLDER_IMAGES.map((url, i) => {
            const imgSelected = selectedImages.has(i);
            return (
              <button
                key={url}
                type="button"
                onClick={() => toggleImage(i)}
                className={`flex flex-col gap-1 text-left ${focusRing}`}
                aria-label={`${IMAGE_LABELS[i]}${imgSelected ? " – ausgewählt" : " – nicht ausgewählt"}`}
              >
                <div
                  className={`relative aspect-square rounded-[10px] overflow-hidden border-2 transition-all ${
                    imgSelected
                      ? "border-brand-ink ring-2 ring-brand-ink/20"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={IMAGE_LABELS[i]}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {imgSelected && (
                    <div className="absolute inset-0 bg-brand-ink/10 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full bg-brand-ink text-white flex items-center justify-center">
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 leading-tight text-center">
                  {IMAGE_LABELS[i]}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[12px] text-gray-500">
          {selectedImages.size} von {PLACEHOLDER_IMAGES.length} Bildern ausgewählt
        </p>
      </div>
    </>
  );

  const mobileContent = (
    <>
      {/* KI-Hinweis-Banner */}
      <div className="flex gap-3 p-3 bg-[#F5F0FF] rounded-[10px]">
        <AiStrip />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-brand-ink">
            Ich schreibe den Beitrag für dich.
          </p>
          <p className="text-[12px] text-gray-500 leading-[1.45] mt-0.5">
            Wähle den Ton – ich nutze eure echten Zahlen aus der Telefonassistenz (184 Anrufe, +226
            € gespart letzte Woche). Du kannst jeden Satz ändern.
          </p>
        </div>
      </div>

      {/* Kanäle */}
      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-2">Teilen über</legend>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((channel) => {
            const isChannelActive = selectedChannel === channel.id;
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => setSelectedChannel(channel.id)}
                className={`inline-flex items-center justify-center w-[44px] h-[44px] rounded-[6px] border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                  isChannelActive
                    ? "bg-brand-ink text-white border-brand-ink"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-[#F5F7FA]"
                }`}
                aria-label={channel.label}
              >
                {channel.icon}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Tonalität */}
      <div>
        <span className="text-[13px] font-semibold text-brand-ink mb-2 block">Tonalität</span>
        <div className="grid grid-cols-2 gap-1.5">
          {TONES.map((t) => {
            const isActive = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleToneChange(t.id)}
                className={`h-[44px] text-[13px] font-medium rounded-[6px] transition-colors ${focusRing} ${
                  isActive
                    ? "bg-brand-ink text-white shadow-sm"
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-[#F5F7FA]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Beitrags-Aktionen Mobile */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleResetMessage}
          className="h-[44px] px-3 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-[6px] hover:bg-[#F5F7FA] transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
        >
          <Repeat size={14} />
          Neu
        </button>
        <button
          type="button"
          onClick={shortenMessage}
          className="h-[44px] px-3 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-[6px] hover:bg-[#F5F7FA] transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
        >
          <Minus size={14} />
          Kürzer
        </button>
      </div>

      {/* Textarea */}
      <div>
        <label
          htmlFor="share-message-mobile"
          className="text-[13px] font-semibold text-brand-ink mb-2 block"
        >
          Nachricht
        </label>
        <textarea
          id="share-message-mobile"
          value={message}
          onChange={(e) => {
            if (e.target.value.length <= maxChars) {
              setMessage(e.target.value);
            }
          }}
          rows={4}
          className="w-full h-[44px] min-h-[100px] px-3 py-2.5 border border-gray-300 rounded-[6px] text-[13px] text-brand-ink bg-white placeholder-gray-400 resize-none transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] focus:border-brand-ink"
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

      {/* 2x2 Bildpool Mobile */}
      <div>
        <span className="text-[13px] font-semibold text-brand-ink mb-2 block">
          Bilder auswählen
        </span>
        <div className="grid grid-cols-2 gap-2">
          {PLACEHOLDER_IMAGES.map((url, i) => {
            const imgSelected = selectedImages.has(i);
            return (
              <button
                key={url}
                type="button"
                onClick={() => toggleImage(i)}
                className={`flex flex-col gap-1 text-left ${focusRing}`}
                aria-label={`${IMAGE_LABELS[i]}${imgSelected ? " – ausgewählt" : " – nicht ausgewählt"}`}
              >
                <div
                  className={`relative aspect-square rounded-[10px] overflow-hidden border-2 transition-all ${
                    imgSelected
                      ? "border-brand-ink ring-2 ring-brand-ink/20"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={IMAGE_LABELS[i]}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {imgSelected && (
                    <div className="absolute inset-0 bg-brand-ink/10 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full bg-brand-ink text-white flex items-center justify-center">
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 leading-tight text-center">
                  {IMAGE_LABELS[i]}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[12px] text-gray-500">
          {selectedImages.size} von {PLACEHOLDER_IMAGES.length} Bildern ausgewählt
        </p>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop */}
      <div className="fixed inset-0 z-[60] items-center justify-center p-4 max-md:hidden flex">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div
          className="relative z-10 w-full max-w-[640px] max-h-[90vh] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col"
          // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          role="dialog"
          aria-modal="true"
          aria-label="Empfehlung teilen"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
              Empfehlung teilen
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-[36px] h-[36px] max-md:w-[44px] max-md:h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
              aria-label="Schließen"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="px-6 py-5 space-y-5 overflow-y-auto">{desktopContent}</div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 shrink-0">
            <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
              <Shield size={14} className="shrink-0" />
              <span>Ohne Klient:innen-Daten · Motive von Orai freigegeben</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="relative h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
              >
                <Copy size={14} />
                Kopieren
                {showCopiedChip && (
                  <span className="absolute -top-1 right-0 inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-700 text-[11px] font-medium rounded-full border border-green-200 whitespace-nowrap">
                    <Check size={10} strokeWidth={3} />
                    Kopiert
                  </span>
                )}
              </button>
              <button
                type="button"
                className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
              >
                {CHANNELS.find((c) => c.id === selectedChannel)?.icon ?? <Linkedin size={14} />}
                {channelLabel[selectedChannel]}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-[60] max-md:flex md:hidden flex-col justify-end">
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
          // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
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
                className={`w-[44px] h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`}
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">{mobileContent}</div>

          {/* Mobile Footer */}
          <div className="px-5 py-4 border-t border-gray-200 space-y-2">
            <button
              type="button"
              onClick={handleCopy}
              className={`relative w-full h-[44px] text-[14px] font-medium bg-white border border-gray-300 text-gray-700 rounded-[6px] flex items-center justify-center gap-1.5 ${focusRing}`}
            >
              <Copy size={16} />
              Kopieren
              {showCopiedChip && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-700 text-[11px] font-medium rounded-full border border-green-200">
                  <Check size={10} strokeWidth={3} />
                  Kopiert
                </span>
              )}
            </button>
            <button
              type="button"
              className={`w-full h-[48px] text-[14px] font-medium bg-brand-ink text-white rounded-[6px] flex items-center justify-center gap-1.5 ${focusRing}`}
            >
              {CHANNELS.find((c) => c.id === selectedChannel)?.icon}
              Teilen
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
