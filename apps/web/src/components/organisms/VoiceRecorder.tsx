"use client";

import { MicIcon } from "@/components/icons/MicIcon";
import { API_BASE } from "@/lib/constants";
import { AlertCircle, Check } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "uploading" | "done" | "error";

const MAX_SECONDS = 300;
const WARN_AT_SECONDS = 270;
const BAR_COUNT = 100;
const MIN_BAR_H = 8;
const MAX_BAR_H = 40;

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

interface WaveformCanvasProps {
  analyser: AnalyserNode | null;
  collapsed: boolean;
}

function WaveformCanvas({ analyser, collapsed }: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const prefersReducedMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawStatic = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;
      const barW = w / BAR_COUNT;
      const midH = (MIN_BAR_H + MAX_BAR_H) / 2;
      for (let i = 0; i < BAR_COUNT; i++) {
        const hue = (i / BAR_COUNT) * 360;
        ctx.strokeStyle = `hsl(${hue}, 90%, 60%)`;
        ctx.lineWidth = 2;
        const x = i * barW + barW / 2;
        const cy = h / 2;
        ctx.beginPath();
        ctx.moveTo(x, cy - midH / 2);
        ctx.lineTo(x, cy + midH / 2);
        ctx.stroke();
      }
    };

    if (prefersReducedMotion || !analyser) {
      drawStatic();
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const step = Math.max(1, Math.floor(bufferLength / BAR_COUNT));

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;
      const barW = w / BAR_COUNT;

      for (let i = 0; i < BAR_COUNT; i++) {
        let sum = 0;
        for (let j = 0; j < step; j++) {
          sum += dataArray[i * step + j] ?? 0;
        }
        const avg = sum / step;
        const normalized = avg / 255;
        const barH = MIN_BAR_H + normalized * (MAX_BAR_H - MIN_BAR_H);
        const hue = (i / BAR_COUNT) * 360;
        ctx.strokeStyle = `hsl(${hue}, 90%, 60%)`;
        ctx.lineWidth = 2;
        const x = i * barW + barW / 2;
        const cy = h / 2;
        // Mirrored Y-axis
        ctx.beginPath();
        ctx.moveTo(x, cy - barH / 2);
        ctx.lineTo(x, cy + barH / 2);
        ctx.stroke();
      }
    };

    draw();

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [analyser, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={300}
      height={60}
      className="transition-all duration-200"
      style={{
        opacity: collapsed ? 0 : 1,
        transform: collapsed ? "scaleY(0)" : "scaleY(1)",
        transformOrigin: "center",
      }}
    />
  );
}

export function VoiceRecorder({ onTranscriptReady }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [editedTranscript, setEditedTranscript] = useState("");
  const [showSuccessIcon, setShowSuccessIcon] = useState(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    setDraft(null);
    setEditedTranscript("");
    setShowSuccessIcon(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // AnalyserNode for waveform RMS
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      setAnalyserNode(analyser);

      const mimeType = detectMimeType();
      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        for (const track of stream.getTracks()) track.stop();
        audioCtx.close();
        audioCtxRef.current = null;
        setAnalyserNode(null);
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
          const newDraft: VoiceDraft = await res.json();
          setDraft(newDraft);
          setEditedTranscript(newDraft.transcript);
          setShowSuccessIcon(true);
          setState("done");
          setTimeout(() => setShowSuccessIcon(false), 1200);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload fehlgeschlagen");
          setState("error");
        }
      };

      mediaRecorder.start();
      setState("recording");

      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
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

  const reset = useCallback(() => {
    setState("idle");
    setError(null);
    setElapsed(0);
    setDraft(null);
    setEditedTranscript("");
    setShowSuccessIcon(false);
    setAnalyserNode(null);
    chunksRef.current = [];
  }, []);

  const submitTranscript = useCallback(() => {
    if (draft) {
      onTranscriptReadyRef.current({ ...draft, transcript: editedTranscript });
      reset();
    }
  }, [draft, editedTranscript, reset]);

  const remaining = MAX_SECONDS - elapsed;
  const isNearLimit = state === "recording" && elapsed >= WARN_AT_SECONDS;

  return (
    <section className="flex flex-col items-center gap-6 py-8">
      {/* Idle */}
      {state === "idle" && (
        <>
          <button
            type="button"
            onClick={startRecording}
            className="btn-ai--border w-28 h-28 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            aria-label="Aufnahme starten"
          >
            <MicIcon className="w-12 h-12 text-[var(--brand-ink)] opacity-50" />
          </button>
          <p className="text-gray-400 text-sm text-center px-4">
            Mikrofon-Taste drücken, um Aufnahme zu starten
          </p>
        </>
      )}

      {/* Recording — waveform + pulsing radial-gradient outline, NO red circle */}
      {state === "recording" && (
        <>
          <button
            type="button"
            onClick={stopRecording}
            className="voice-recorder__pulse w-28 h-28 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform focus:outline-none"
            aria-label="Aufnahme stoppen"
          >
            <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
          </button>
          <WaveformCanvas analyser={analyserNode} collapsed={false} />
          <p
            className={`text-sm font-mono font-semibold ${
              isNearLimit ? "text-orange-600" : "text-[var(--brand-ink)]"
            }`}
          >
            {fmtElapsed(elapsed)}
            {isNearLimit && ` — endet in ${remaining}s`}
          </p>
          {!isNearLimit && <p className="text-xs text-gray-400">max. {fmtElapsed(MAX_SECONDS)}</p>}
        </>
      )}

      {/* Uploading — waveform collapses, then rainbow pulse loop */}
      {state === "uploading" && (
        <div className="flex flex-col items-center gap-4">
          <WaveformCanvas analyser={null} collapsed={true} />
          <div
            className="w-12 h-12 rounded-full btn-ai--border voice-recorder__rainbow-pulse"
            aria-label="Wird verarbeitet"
          />
          <p className="text-gray-600 text-sm">Transkription läuft…</p>
        </div>
      )}

      {/* Done — success icon 1.2s, then editable transcript */}
      {state === "done" && showSuccessIcon && (
        <div className="voice-recorder__scale-in flex items-center justify-center w-28 h-28">
          <Check className="w-12 h-12 text-green-500" strokeWidth={2.5} />
        </div>
      )}

      {state === "done" && !showSuccessIcon && draft && (
        <div className="w-full max-w-lg flex flex-col gap-3 px-2">
          <textarea
            value={editedTranscript}
            onChange={(e) => setEditedTranscript(e.target.value)}
            className="w-full rounded-xl border border-gray-200 p-3 resize-y focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
            style={{ minHeight: "120px", fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            placeholder="Transkript bearbeiten…"
            aria-label="Transkript bearbeiten"
          />
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={submitTranscript}
              className="px-6 py-2 bg-[var(--brand-ink)] text-white rounded-xl text-sm font-medium active:scale-95 transition-transform"
            >
              Übernehmen
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {state === "error" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <AlertCircle className="w-12 h-12 text-red-500" />
          <p className="text-red-600 text-sm">{error}</p>
          <div className="flex flex-col gap-2 items-center">
            <button
              type="button"
              onClick={startRecording}
              className="px-6 py-3 bg-gray-100 text-gray-800 rounded-xl font-medium active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
            >
              Erneut versuchen
            </button>
            {error?.includes("Mikrofon") && (
              <button type="button" onClick={reset} className="text-xs text-gray-400 underline">
                Abbrechen
              </button>
            )}
            {error?.includes("Mikrofon") && (
              <p className="text-xs text-gray-400 max-w-xs mt-1">
                Mikrofon-Zugriff in den Browser-Einstellungen erlauben und neu laden.
              </p>
            )}
          </div>
        </div>
      )}

      <style>{`
        .voice-recorder__pulse {
          background: radial-gradient(circle at center, color-mix(in srgb, var(--brand-ink, #7c3aed) 20%, transparent) 0%, transparent 70%);
          box-shadow: 0 0 0 0 color-mix(in srgb, var(--brand-ink, #7c3aed) 40%, transparent);
          animation: voice-pulse 1.5s ease-in-out infinite;
          border: 2px solid transparent;
          background-clip: padding-box;
        }
        @keyframes voice-pulse {
          0%   { box-shadow: 0 0 0 0   color-mix(in srgb, var(--brand-ink, #7c3aed) 40%, transparent); }
          50%  { box-shadow: 0 0 0 14px color-mix(in srgb, var(--brand-ink, #7c3aed) 0%,  transparent); }
          100% { box-shadow: 0 0 0 0   color-mix(in srgb, var(--brand-ink, #7c3aed) 40%, transparent); }
        }
        .voice-recorder__rainbow-pulse {
          animation: voice-rainbow-pulse 1.2s ease-in-out infinite;
        }
        @keyframes voice-rainbow-pulse {
          0%   { filter: hue-rotate(0deg)   brightness(1);   }
          50%  { filter: hue-rotate(180deg) brightness(1.2); }
          100% { filter: hue-rotate(360deg) brightness(1);   }
        }
        .voice-recorder__scale-in {
          animation: voice-scale-in 200ms ease-out forwards;
        }
        @keyframes voice-scale-in {
          from { transform: scale(0.9); opacity: 0; }
          to   { transform: scale(1.0); opacity: 1; }
        }
      `}</style>
    </section>
  );
}
