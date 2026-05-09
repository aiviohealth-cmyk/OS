"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { KlientIntakeDaten, IntakeMethod, Medikament } from "./types";

type QrState = "idle" | "scanning" | "success" | "error" | "unsupported";

interface QrIntakeFlowProps {
  mode: Extract<IntakeMethod, "verordnung_qr" | "medikationsplan_qr">;
  onData: (data: KlientIntakeDaten) => void;
  onCancel: () => void;
}

// ── Parsers ──────────────────────────────────────────────────────────────────

function parseVerordnungQr(raw: string): KlientIntakeDaten {
  // Muster 10 / 13 / 16 QR encoding is a key=value or pipe-delimited format.
  // Reference: KBV_ITA_VGEX format used on German prescription QR codes.
  // Format example:
  //   HC1:... (for EU DCC)
  // Or proprietary KBV format:
  //   MR1\nPN|Mustermann|Max|19800101\nIC|F32.9\n...
  const data: KlientIntakeDaten = {};

  // Attempt KBV-style pipe-delimited parse
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const [tag, ...parts] = line.split("|");
    switch (tag?.trim().toUpperCase()) {
      case "PN": // Patient Name
        data.nachname = parts[0]?.trim() || undefined;
        data.vorname = parts[1]?.trim() || undefined;
        if (parts[2]?.trim()) data.geburtsdatum = formatDate(parts[2].trim());
        break;
      case "VI": // Versicherteninfo
        data.versichertenNummer = parts[0]?.trim() || undefined;
        data.krankenkasse = parts[1]?.trim() || undefined;
        break;
      case "IC": // ICD-Code
        data.icdDiagnosen = [...(data.icdDiagnosen ?? []), ...(parts.filter(Boolean))];
        break;
      case "LS": // Leistung
        data.verordneteLeistungen = [...(data.verordneteLeistungen ?? []), parts.join(" ").trim()];
        break;
      case "VZ": // Verordnungszeitraum (von|bis)
        data.verordnungVon = parts[0]?.trim() ? formatDate(parts[0].trim()) : undefined;
        data.verordnungBis = parts[1]?.trim() ? formatDate(parts[1].trim()) : undefined;
        break;
      case "AZ": // Arzt
        data.arzt = parts.filter(Boolean).join(" ").trim() || undefined;
        break;
      case "PR": // Praxis
        data.praxis = parts.filter(Boolean).join(" ").trim() || undefined;
        break;
    }
  }

  // If parsing yielded nothing, treat raw string as opaque and leave data mostly empty
  // so the review form gives the user a chance to fill it in.
  return data;
}

function parseMedikationsplanQr(raw: string): KlientIntakeDaten {
  // AMTS-Standard (Aktionsplan Medikationssicherheit) QR format
  // Segment identifiers: P (Patient), A (Arzt), M (Medikament), Z (Zusatzzeile)
  const data: KlientIntakeDaten = {};
  const medikamente: Medikament[] = [];
  let currentMed: Medikament | null = null;

  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const parts = line.split("|");
    const tag = parts[0]?.trim().toUpperCase();

    switch (tag) {
      case "P": // Patient
        data.nachname = parts[1]?.trim() || undefined;
        data.vorname = parts[2]?.trim() || undefined;
        if (parts[3]?.trim()) data.geburtsdatum = formatDate(parts[3].trim());
        break;
      case "A": // Arzt / Praxis
        data.arzt = [parts[1], parts[2]].filter(Boolean).join(" ").trim() || undefined;
        data.praxis = parts[3]?.trim() || undefined;
        break;
      case "M": // Medikament
        if (currentMed) medikamente.push(currentMed);
        currentMed = {
          name: parts[1]?.trim() ?? "Unbekannt",
          staerke: parts[2]?.trim() || undefined,
          darreichungsform: parts[3]?.trim() || undefined,
          dosierungMorgens: parts[4]?.trim() || undefined,
          dosierungMittags: parts[5]?.trim() || undefined,
          dosierungAbends: parts[6]?.trim() || undefined,
          dosierungNachts: parts[7]?.trim() || undefined,
        };
        break;
      case "Z": // Zusatzzeile (Hinweis zum letzten Medikament)
        if (currentMed) currentMed.einnahmehinweis = parts[1]?.trim() || undefined;
        break;
    }
  }
  if (currentMed) medikamente.push(currentMed);
  if (medikamente.length > 0) data.medikamente = medikamente;

  return data;
}

function formatDate(raw: string): string {
  // Normalize YYYYMMDD → YYYY-MM-DD or leave ISO format as-is
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  return raw;
}

// ── Component ─────────────────────────────────────────────────────────────────

const LABELS = {
  verordnung_qr: {
    title: "Verordnung (QR-Code)",
    subtitle: "Muster 10 / 13 / 16 — Kamera auf QR-Code richten",
    fields: ["Name & Vorname", "Geburtsdatum", "Versicherungsnummer", "ICD-Diagnosen", "Verordnete Leistungen", "Arzt / Praxis"],
  },
  medikationsplan_qr: {
    title: "Medikationsplan (QR-Code)",
    subtitle: "AMTS-Standard — Kamera auf QR-Code richten",
    fields: ["Name & Vorname", "Medikamentenliste", "Dosierung (Mo/Mi/Ab/Na)", "Einnahmehinweise"],
  },
} as const;

export function QrIntakeFlow({ mode, onData, onCancel }: QrIntakeFlowProps) {
  const [state, setState] = useState<QrState>("idle");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const label = LABELS[mode];

  const isBarcodeDetectorSupported =
    typeof window !== "undefined" && "BarcodeDetector" in window;

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t: MediaStreamTrack) => t.stop());
    streamRef.current = null;
  }, []);

  const startScan = useCallback(async () => {
    setError(null);

    setState("scanning");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      let detector;
      if (isBarcodeDetectorSupported) {
        // @ts-expect-error — BarcodeDetector not yet in TS lib
        detector = new BarcodeDetector({ formats: ["qr_code"] });
      }

      const scanFrame = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          rafRef.current = requestAnimationFrame(scanFrame);
          return;
        }
        try {
          if (isBarcodeDetectorSupported && detector) {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0) {
              const raw: string = barcodes[0].rawValue;
              stopCamera();
              const parsed =
                mode === "verordnung_qr"
                  ? parseVerordnungQr(raw)
                  : parseMedikationsplanQr(raw);
              setState("success");
              onData(parsed);
              return;
            }
          } else if (jsQR) {
            if (!canvasRef.current) return;
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');
            if (!context) return;
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
            if (code) {
              stopCamera();
              const parsed =
                mode === "verordnung_qr"
                  ? parseVerordnungQr(code.data)
                  : parseMedikationsplanQr(code.data);
              setState("success");
              onData(parsed);
              return;
            }
          }
        } catch {
          // frame decode error — continue scanning
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      stopCamera();
      const msg = (err as Error).message ?? "";
      setError(
        msg.includes("permission") || msg.includes("denied") || msg.includes("NotAllowed")
          ? "Kamera-Zugriff verweigert. Bitte erlauben Sie den Kamera-Zugriff in den Browser-Einstellungen."
          : "Kamera konnte nicht gestartet werden. Bitte erneut versuchen."
      );
      setState("error");
    }
  }, [isBarcodeDetectorSupported, mode, onData, stopCamera, jsQR]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const cancelScan = useCallback(() => {
    stopCamera();
    setState("idle");
  }, [stopCamera]);

  // Remove dead code: state 'unsupported' is never set
  // if (state === "unsupported") {
  //   return (
  //     <div className="flex flex-col items-center gap-5 py-8 text-center px-4">
  //       <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
  //         <AlertIcon className="w-8 h-8 text-yellow-500" />
  //       </div>
  //       <div>
  //         <h3 className="font-semibold text-gray-900 text-lg">QR-Scan wird geladen...</h3>
  //         <p className="text-sm text-gray-500 mt-1">
  //           Für iOS wird der QR-Scanner initialisiert.
  //         </p>
  //       </div>
  //     </div>
  //   );
  //

  if (state === "scanning") {
    return (
      <div className="flex flex-col items-stretch gap-0">
        <div className="relative bg-black aspect-[4/3] w-full overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
            aria-label="Kamera-Vorschau"
          />
          {/* Scan target overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-52 h-52 relative">
              <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
              <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
              <div className="absolute inset-x-0 top-1/2 h-0.5 bg-blue-400/70 animate-scan" />
            </div>
          </div>
        </div>
        <div className="px-4 py-5 flex flex-col items-center gap-4">
          <p className="text-sm text-gray-600 text-center">
            QR-Code vollständig im Rahmen positionieren
          </p>
          <button
            type="button"
            onClick={cancelScan}
            className="w-full py-4 bg-gray-100 text-gray-700 font-medium rounded-xl active:scale-95 transition-transform"
          >
            Abbrechen
          </button>
        </div>
      </div>
    );
  }

  if (state === "success") {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center px-4">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
          <CheckIcon className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="font-semibold text-gray-900 text-lg">QR-Code gelesen</h3>
        <p className="text-sm text-gray-500">Daten werden in das Formular übertragen…</p>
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
          <h3 className="font-semibold text-gray-900 text-lg">Fehler</h3>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <div className="flex flex-col w-full gap-3">
          <button type="button" onClick={startScan} className="w-full py-4 bg-blue-600 text-white font-semibold rounded-xl active:scale-95 transition-transform">
            Erneut versuchen
          </button>
          <button type="button" onClick={onCancel} className="w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-xl active:scale-95 transition-transform">
            Abbrechen
          </button>
        </div>
      </div>
    );
  }

  // idle
  return (
    <div className="flex flex-col items-center gap-6 py-8 text-center px-4">
      <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center">
        <QrCodeIcon className="w-12 h-12 text-blue-500" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-900 text-lg">{label.title}</h3>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{label.subtitle}</p>
      </div>
      <div className="bg-blue-50 rounded-2xl p-4 w-full text-left">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Übertragene Felder</p>
        <ul className="text-sm text-blue-800 space-y-1">
          {label.fields.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </div>
        <button
          type="button"
          onClick={startScan}
          disabled={!isBarcodeDetectorSupported && !jsQR}
          className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl shadow-md active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {(!isBarcodeDetectorSupported && !jsQR) ? "Lädt..." : "Kamera starten"}
        </button>
    </div
      <div>
        <h3 className="font-semibold text-gray-900 text-lg">{label.title}</h3>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{label.subtitle}</p>
      </div>
      <div className="bg-blue-50 rounded-2xl p-4 w-full text-left">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Übertragene Felder</p>
        <ul className="text-sm text-blue-800 space-y-1">
          {label.fields.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </div>
        <button
          type="button"
          onClick={startScan}
          disabled={!isBarcodeDetectorSupported && !jsQR}
          className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl shadow-md active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {(!isBarcodeDetectorSupported && !jsQR) ? "Lädt..." : "Kamera starten"}
        </button>
    </div>
      <div>
        <h3 className="font-semibold text-gray-900 text-lg">{label.title}</h3>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{label.subtitle}</p>
      </div>
      <div className="bg-blue-50 rounded-2xl p-4 w-full text-left">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Übertragene Felder</p>
        <ul className="text-sm text-blue-800 space-y-1">
          {label.fields.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </div>
        <button
          type="button"
          onClick={startScan}
          disabled={!isBarcodeDetectorSupported && !jsQR}
          className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl shadow-md active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {(!isBarcodeDetectorSupported && !jsQR) ? "Lädt..." : "Kamera starten"}
        </button>
    </div>
  );
      <button type="button" onClick={onCancel} className="text-sm text-gray-400 underline">
        Abbrechen
      </button>
    </div>
  );
}

function QrCodeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
