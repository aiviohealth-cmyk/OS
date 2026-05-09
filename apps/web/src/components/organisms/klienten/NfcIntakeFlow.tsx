"use client";

import { useState, useEffect, useCallback } from "react";
import type { KlientIntakeDaten } from "./types";

type NfcState = "idle" | "scanning" | "success" | "error" | "unsupported";

// Web NFC API types (not yet in TypeScript lib)
interface NDEFRecord {
  recordType: string;
  mediaType?: string;
  id?: string;
  data?: DataView;
  encoding?: string;
  lang?: string;
}

interface NDEFReadingEvent extends Event {
  serialNumber: string;
  message: { records: NDEFRecord[] };
}

interface NfcIntakeFlowProps {
  onData: (data: KlientIntakeDaten) => void;
  onFallback: () => void;
  onCancel: () => void;
}

function parseEgkNdefRecord(record: NDEFRecord): Partial<KlientIntakeDaten> {
  // eGK NDEF records typically encode VCard or proprietary XML.
  // We attempt text extraction and best-effort parsing.
  try {
    const decoder = new TextDecoder();
    const text = record.data ? decoder.decode(record.data) : "";

    // Try VCard format (BEGIN:VCARD)
    if (text.includes("BEGIN:VCARD")) {
      return parseVCard(text);
    }
    // Try XML (eGK XML container)
    if (text.includes("<VD>") || text.includes("<Versicherter>")) {
      return parseEgkXml(text);
    }
    // Fallback: return raw text as a note
    return {};
  } catch {
    return {};
  }
}

function parseVCard(vcard: string): Partial<KlientIntakeDaten> {
  const lines = vcard.split(/\r?\n/);
  const get = (prefix: string) =>
    lines
      .find((l) => l.startsWith(prefix))
      ?.slice(prefix.length)
      .trim() ?? undefined;

  const fn = get("FN:");
  const nameParts = fn?.split(" ") ?? [];
  const bday = get("BDAY:");

  return {
    vorname: nameParts.slice(0, -1).join(" ") || undefined,
    nachname: nameParts[nameParts.length - 1] || undefined,
    geburtsdatum: bday
      ? bday.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")
      : undefined,
  };
}

function parseEgkXml(xml: string): Partial<KlientIntakeDaten> {
  const extract = (tag: string) => {
    const m = xml.match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`));
    return m?.[1]?.trim() || undefined;
  };
  return {
    vorname: extract("Vorname"),
    nachname: extract("Nachname") ?? extract("Name"),
    geburtsdatum: extract("Geburtsdatum"),
    versichertenNummer: extract("Versicherten_ID") ?? extract("VersichertenID"),
    krankenkasse: extract("Kostentraegername") ?? extract("Name"),
  };
}

export function NfcIntakeFlow({
  onData,
  onFallback,
  onCancel,
}: NfcIntakeFlowProps) {
  const [state, setState] = useState<NfcState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [abortController, setAbortController] =
    useState<AbortController | null>(null);

  const isSupported = typeof window !== "undefined" && "NDEFReader" in window;

  useEffect(() => {
    if (!isSupported) setState("unsupported");
  }, [isSupported]);

  const startScan = useCallback(async () => {
    if (!isSupported) return;
    setState("scanning");
    setError(null);

    const controller = new AbortController();
    setAbortController(controller);

    try {
      // @ts-expect-error — Web NFC API not yet in TypeScript lib
      const reader = new NDEFReader();
      await reader.scan({ signal: controller.signal });

      reader.onreadingerror = () => {
        setError("Karte konnte nicht gelesen werden. Bitte erneut versuchen.");
        setState("error");
      };

      reader.onreading = (event: NDEFReadingEvent) => {
        controller.abort();
        const data: KlientIntakeDaten = {};
        for (const record of event.message.records) {
          Object.assign(data, parseEgkNdefRecord(record));
        }
        setState("success");
        onData(data);
      };
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const msg = (err as Error).message ?? "NFC-Scan fehlgeschlagen";
      setError(
        msg.includes("permission") || msg.includes("denied")
          ? "NFC-Zugriff verweigert. Bitte prüfen Sie die Browser-Berechtigungen."
          : msg,
      );
      setState("error");
    }
  }, [isSupported, onData]);

  const cancelScan = useCallback(() => {
    abortController?.abort();
    setState("idle");
  }, [abortController]);

  if (state === "unsupported") {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center px-4">
        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
          <AlertIcon className="w-8 h-8 text-yellow-500" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900 text-lg">
            NFC nicht verfügbar
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Dieses Gerät oder der Browser unterstützt keine Web-NFC-Funktion.
            Bitte Chrome auf Android verwenden oder manuell eingeben.
          </p>
        </div>
        <button
          type="button"
          onClick={onFallback}
          className="w-full max-w-xs py-4 bg-blue-600 text-white font-semibold rounded-xl active:scale-95 transition-transform"
        >
          Manuell eingeben
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-gray-400"
        >
          Abbrechen
        </button>
      </div>
    );
  }

  if (state === "scanning") {
    return (
      <div className="flex flex-col items-center gap-6 py-8 text-center px-4">
        <div className="relative w-28 h-28">
          <div className="absolute inset-0 rounded-full border-4 border-blue-200 animate-ping opacity-75" />
          <div className="absolute inset-0 rounded-full border-4 border-blue-400 animate-pulse" />
          <div className="w-28 h-28 rounded-full bg-blue-50 flex items-center justify-center">
            <NfcWaveIcon className="w-14 h-14 text-blue-500" />
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900 text-lg">
            Karte auflegen
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Halten Sie die Krankenkassenkarte an die Rückseite des Geräts
          </p>
        </div>
        <button
          type="button"
          onClick={cancelScan}
          className="px-8 py-3 text-gray-500 rounded-xl border border-gray-200 bg-white active:scale-95 transition-transform"
        >
          Abbrechen
        </button>
      </div>
    );
  }

  if (state === "success") {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center px-4">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
          <CheckIcon className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="font-semibold text-gray-900 text-lg">Karte gelesen</h3>
        <p className="text-sm text-gray-500">
          Daten werden in das Formular übertragen…
        </p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center px-4">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
          <AlertIcon className="w-8 h-8 text-red-500" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900 text-lg">
            Fehler beim Lesen
          </h3>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <div className="flex flex-col w-full gap-3">
          <button
            type="button"
            onClick={startScan}
            className="w-full py-4 bg-blue-600 text-white font-semibold rounded-xl active:scale-95 transition-transform"
          >
            Erneut versuchen
          </button>
          <button
            type="button"
            onClick={onFallback}
            className="w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-xl active:scale-95 transition-transform"
          >
            Manuell eingeben
          </button>
        </div>
      </div>
    );
  }

  // idle state
  return (
    <div className="flex flex-col items-center gap-6 py-8 text-center px-4">
      <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center">
        <NfcWaveIcon className="w-12 h-12 text-blue-500" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-900 text-lg">
          Krankenkassenkarte (NFC)
        </h3>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">
          Gerät muss NFC-fähig sein. Die Karte auflegen und Stammdaten werden
          automatisch übernommen.
        </p>
      </div>
      <div className="bg-blue-50 rounded-2xl p-4 w-full text-left">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">
          Übertragene Felder
        </p>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Name &amp; Vorname</li>
          <li>• Geburtsdatum</li>
          <li>• Versicherungsnummer</li>
          <li>• Krankenkasse</li>
        </ul>
      </div>
      <button
        type="button"
        onClick={startScan}
        className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl shadow-md active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        NFC-Scan starten
      </button>
      <button
        type="button"
        onClick={onFallback}
        className="text-sm text-gray-400 underline"
      >
        Stattdessen manuell eingeben
      </button>
    </div>
  );
}

// Minimal icon components

function NfcWaveIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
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

function CheckIcon({ className }: { className?: string }) {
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
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function AlertIcon({ className }: { className?: string }) {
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
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
