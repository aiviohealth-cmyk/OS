"use client";

import { MicIcon } from "@/components/icons/MicIcon";
import { API_BASE } from "@/lib/constants";
import { Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "uploading" | "done" | "error";

const MAX_SECONDS = 300;
const WARN_AT_SECONDS = 270;
const WAVEFORM_POINTS = 100;

export interface VoiceDraft {
  draftId: string;
  transcript: string;
}

interface VoiceRecorderProps {
  onTranscriptReady: (draft: VoiceDraft) => void;
}

function detectMimeType(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function fmtElapsed(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// Rainbow gradient for waveform stroke
const RAINBOW_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

function hexToRgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function getRainbowColor(index: number, total: number): string {
  const t = index / (total - 1);
  const scaled = t * (RAINBOW_COLORS.length - 1);
  const i = Math.floor(scaled);
  const frac = scaled - i;
  const c1 = RAINBOW_COLORS[Math.min(i, RAINBOW_COLORS.length - 1)] as string;
  const c2 = RAINBOW_COLORS[Math.min(i + 1, RAINBOW_COLORS.length - 1)] as string;
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  const r = Math.round(r1 + (r2 - r1) * frac);
  const g = Math.round(g1 + (g2 - g1) * frac);
  const b = Math.round(b1 + (b2 - b1) * frac);
  return `rgb(${r},${g},${b})`;
}

interface WaveformProps {
  analyser: AnalyserNode | null;
}

function LiveWaveform({ analyser }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!analyser || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const step = Math.floor(dataArray.length / WAVEFORM_POINTS);
      const barW = W / WAVEFORM_POINTS;
      const centerY = H / 2;

      for (let i = 0; i < WAVEFORM_POINTS; i++) {
        const value = (dataArray[i * step] ?? 0) / 255;
        const barH = value * centerY;
        const x = i * barW;
        const color = getRainbowColor(i, WAVEFORM_POINTS);

        ctx.fillStyle = color;
        // Top half
        ctx.fillRect(x + 1, centerY - barH, barW - 2, barH);
        // Bottom half (mirror)
        ctx.fillRect(x + 1, centerY, barW - 2, barH);
      }
    };

    draw();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [analyser]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={80}
      className="rounded-xl"
      role="img"
      aria-label="Live-Waveform"
    />
  );
}

export function VoiceRecorder({ onTranscriptReady }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [partialTranscript, setPartialTranscript] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoStopRef.current) clearTimeout(autoStopRef.current);
      for (const t of mediaRecorderRef.current?.stream?.getTracks() ?? []) t.stop();
      audioCtxRef.current?.close();
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      setState("uploading");
      mediaRecorderRef.current.stop();
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setElapsed(0);
    setLiveTranscript("");
    setPartialTranscript("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = detectMimeType();
      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      // Set up AnalyserNode for waveform
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 512;
      source.connect(analyserNode);
      setAnalyser(analyserNode);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        for (const track of stream.getTracks()) track.stop();
        audioCtxRef.current?.close();
        setAnalyser(null);
        if (timerRef.current) clearInterval(timerRef.current);
        if (autoStopRef.current) clearTimeout(autoStopRef.current);

        const resolvedMime = mediaRecorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        const ext = resolvedMime.includes("mp4") ? "mp4" : "webm";

        try {
          const formData = new FormData();
          formData.append("audio", blob, `recording.${ext}`);
          const res = await fetch(`${API_BASE}/api/v1/voice/document`, {
            method: "POST",
            body: formData,
            credentials: "include",
          });
          if (!res.ok) throw new Error(`Upload fehlgeschlagen (${res.status})`);
          const draft: VoiceDraft = await res.json();
          setPartialTranscript(draft.transcript ?? "");
          setState("done");
          onTranscriptReadyRef.current(draft);
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Upload fehlgeschlagen";
          setError(msg);
          setState("error");
        }
      };

      mediaRecorder.start();
      setState("recording");

      timerRef.current = setInterval(() => {
        setElapsed((s: number) => s + 1);
      }, 1000);
      autoStopRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state !== "inactive") {
          mediaRecorderRef.current?.stop();
          setState("uploading");
        }
      }, MAX_SECONDS * 1000);
    } catch {
      setError("Mikrofon-Zugriff verweigert. Bitte erlauben Sie den Mikrofon-Zugriff.");
      setState("error");
    }
  }, []);

  const reset = () => {
    setState("idle");
    setError(null);
    setElapsed(0);
    setLiveTranscript("");
    setPartialTranscript("");
    chunksRef.current = [];
  };

  const remaining = MAX_SECONDS - elapsed;
  const isNearLimit = state === "recording" && elapsed >= WARN_AT_SECONDS;

  return (
    <section className="flex flex-col items-center gap-6 py-8">
      {(state === "idle" || state === "done") && (
        <button
          type="button"
          onClick={startRecording}
          className="btn-ai--border w-28 h-28 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          aria-label="Aufnahme starten"
        >
          <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
        </button>
      )}

      {state === "recording" && (
        <>
          {/* V12: Rainbow border instead of bg-red-600 */}
          <button
            type="button"
            onClick={stopRecording}
            className={`btn-ai--border w-28 h-28 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform ${isNearLimit ? "border-orange-500" : ""}`}
            aria-label="Aufnahme stoppen"
          >
            <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
          </button>

          {/* V8: Live Waveform */}
          <LiveWaveform analyser={analyser} />

          {/* V9: Live transcription */}
          {liveTranscript && (
            <p
              className="text-sm text-center px-4 max-w-xs"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 400,
                color: "var(--gray-700, #374151)",
                transition: "opacity 60ms ease-in",
              }}
            >
              {liveTranscript}
            </p>
          )}

          <p
            className={`text-sm font-mono font-semibold ${isNearLimit ? "text-orange-600" : "text-red-600"}`}
          >
            {fmtElapsed(elapsed)}
            {isNearLimit && ` — endet in ${remaining}s`}
          </p>
          {!isNearLimit && <p className="text-xs text-gray-400">max. {fmtElapsed(MAX_SECONDS)}</p>}

          {/* V11: Square icon stop button */}
          <button
            type="button"
            onClick={stopRecording}
            className="px-10 py-4 bg-gray-900 text-white rounded-2xl font-semibold text-lg active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20 flex items-center gap-2"
            aria-label="Aufnahme stoppen"
          >
            <Square className="w-5 h-5" />
            Stopp
          </button>
        </>
      )}

      {/* V13: Processing state visually distinct from recording */}
      {state === "uploading" && (
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-28 h-28">
            {/* Static mic circle */}
            <div className="w-28 h-28 rounded-full btn-ai--border flex items-center justify-center opacity-50">
              <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
            </div>
            {/* Spinning overlay ring */}
            <div
              className="absolute inset-0 rounded-full border-4 border-t-transparent animate-spin"
              style={{ borderColor: "var(--brand-ink) transparent transparent transparent" }}
              aria-hidden="true"
            />
          </div>
          <p className="text-gray-600">Transkription läuft…</p>
        </div>
      )}

      {/* V10: Contextual error with understood part */}
      {state === "error" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-red-600">{error}</p>
          {partialTranscript && (
            <div className="text-sm text-gray-600 bg-gray-50 rounded-xl px-4 py-3 max-w-xs">
              <p className="font-medium mb-1">Verstanden:</p>
              <p className="italic">„{partialTranscript}"</p>
            </div>
          )}
          <button
            type="button"
            onClick={reset}
            className="px-6 py-3 bg-gray-100 text-gray-800 rounded-xl font-medium active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
          >
            {partialTranscript ? "Weiter aufnehmen" : "Erneut versuchen"}
          </button>
        </div>
      )}

      {state === "idle" && (
        <p className="text-gray-400 text-sm text-center px-4">
          Mikrofon-Taste drücken, um Aufnahme zu starten
        </p>
      )}

      {state === "done" && (
        <p className="text-green-600 text-sm font-medium">Neue Aufnahme starten?</p>
      )}
    </section>
  );
}
