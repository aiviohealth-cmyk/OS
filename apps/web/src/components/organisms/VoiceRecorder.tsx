"use client";

import { MicIcon } from "@/components/icons/MicIcon";
import { API_BASE } from "@/lib/constants";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

type RecorderState = "idle" | "listening" | "processing" | "success" | "error";

const MAX_SECONDS = 300;
const WARN_AT_SECONDS = 270;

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

export function VoiceRecorder({ onTranscriptReady }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [waveformData, setWaveformData] = useState<number[]>(new Array(100).fill(0));
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Stable ref keeps onTranscriptReady fresh inside async onstop closure
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoStopRef.current) clearTimeout(autoStopRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
      audioContextRef.current?.close();
      for (const t of mediaRecorderRef.current?.stream?.getTracks() ?? []) t.stop();
    };
  }, []);

  const analyzeAudio = useCallback((stream: MediaStream) => {
    audioContextRef.current = new AudioContext();
    const source = audioContextRef.current.createMediaStreamSource(stream);
    analyserRef.current = audioContextRef.current.createAnalyser();
    analyserRef.current.fftSize = 256;
    source.connect(analyserRef.current);

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

    const updateWaveform = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteFrequencyData(dataArray);

      const values: number[] = [];
      for (let i = 0; i < 100; i++) {
        const index = Math.floor((i / 100) * dataArray.length);
        const value = dataArray[index];
        if (value !== undefined) {
          values.push(value);
        }
      }
      setWaveformData(values);

      animationFrameRef.current = requestAnimationFrame(updateWaveform);
    };

    updateWaveform();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== "listening" || waveformData.every((v) => v === 0)) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    const barWidth = width / 100;

    ctx.clearRect(0, 0, width, height);

    waveformData.forEach((value, index) => {
      const x = index * barWidth;
      const barHeight = (value / 255) * height * 0.8;
      const y = (height - barHeight) / 2;

      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.fillRect(x, y, barWidth - 1, barHeight);
    });
  }, [waveformData, state]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      setState("processing");
      mediaRecorderRef.current.stop();
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setElapsed(0);
    setTranscript("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      analyzeAudio(stream);

      const mimeType = detectMimeType();
      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        for (const track of stream.getTracks()) track.stop();
        if (timerRef.current) clearInterval(timerRef.current);
        if (autoStopRef.current) clearTimeout(autoStopRef.current);
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        audioContextRef.current?.close();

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
          setTranscript(draft.transcript);
          setState("success");
          onTranscriptReadyRef.current(draft);
          successTimeoutRef.current = setTimeout(() => {
            setState("idle");
          }, 5000);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload fehlgeschlagen");
          setState("error");
        }
      };

      mediaRecorder.start();
      setState("listening");

      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
      autoStopRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state !== "inactive") {
          mediaRecorderRef.current?.stop();
          setState("processing");
        }
      }, MAX_SECONDS * 1000);
    } catch {
      setError("Mikrofon-Zugriff verweigert. Bitte erlauben Sie den Mikrofon-Zugriff.");
      setState("error");
    }
  }, [analyzeAudio]);

  const reset = () => {
    setState("idle");
    setError(null);
    setElapsed(0);
    setTranscript("");
    setWaveformData(new Array(100).fill(0));
    chunksRef.current = [];
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    audioContextRef.current?.close();
  };

  const remaining = MAX_SECONDS - elapsed;
  const isNearLimit = state === "listening" && elapsed >= WARN_AT_SECONDS;

  return (
    <section className="flex flex-col items-center gap-6 py-8">
      {(state === "idle" || state === "success") && (
        <button
          type="button"
          onClick={startRecording}
          className="btn-ai--border w-28 h-28 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          aria-label="Aufnahme starten"
        >
          <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
        </button>
      )}

      {state === "listening" && (
        <>
          <div className="relative w-28 h-28 flex items-center justify-center">
            <div className="absolute w-28 h-28 rounded-full bg-red-600 opacity-20 animate-ping" />
            <div
              className={`w-28 h-28 rounded-full flex items-center justify-center shadow-lg relative ${isNearLimit ? "bg-orange-500" : "bg-red-600"}`}
            >
              <MicIcon className="w-12 h-12 text-white" />
            </div>
            <canvas
              ref={canvasRef}
              className="absolute w-28 h-28 rounded-full pointer-events-none"
            />
          </div>
          <p
            className={`text-sm font-mono font-semibold ${isNearLimit ? "text-orange-600" : "text-red-600"}`}
          >
            {fmtElapsed(elapsed)}
            {isNearLimit && ` — endet in ${remaining}s`}
          </p>
          {!isNearLimit && <p className="text-xs text-gray-400">max. {fmtElapsed(MAX_SECONDS)}</p>}
          <button
            type="button"
            onClick={stopRecording}
            className="px-10 py-4 bg-gray-900 text-white rounded-2xl font-semibold text-lg active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
            aria-label="Aufnahme stoppen"
          >
            Stopp
          </button>
        </>
      )}

      {state === "processing" && (
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 border-4 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin"
            aria-label="Wird verarbeitet"
          />
          <p className="text-gray-600">Transkription läuft…</p>
        </div>
      )}

      {state === "success" && (
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-28 h-28 rounded-full bg-green-500 flex items-center justify-center shadow-lg"
            style={{
              animation: "tabIn 200ms ease-out",
            }}
          >
            <Check className="w-12 h-12 text-white" />
          </div>
        </div>
      )}

      {state === "error" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-red-600">{error}</p>
          <button
            type="button"
            onClick={reset}
            className="px-6 py-3 bg-gray-100 text-gray-800 rounded-xl font-medium active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {state === "idle" && (
        <p className="text-gray-400 text-sm text-center px-4">
          Mikrofon-Taste drücken, um Aufnahme zu starten
        </p>
      )}
    </section>
  );
}
