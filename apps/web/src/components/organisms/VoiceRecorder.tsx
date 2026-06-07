"use client";

import { MicIcon } from "@/components/icons/MicIcon";
import { API_BASE } from "@/lib/constants";
import { useCallback, useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "uploading" | "done" | "error";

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
  const [transcript, setTranscript] = useState<string>("");
  const [volume, setVolume] = useState<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  // Stable ref keeps onTranscriptReady fresh inside async onstop closure
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoStopRef.current) clearTimeout(autoStopRef.current);
      for (const t of mediaRecorderRef.current?.stream?.getTracks() ?? []) t.stop();
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      setState("uploading");
      mediaRecorderRef.current.stop();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setElapsed(0);
    setTranscript("");
    setVolume(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Create audio context and nodes for volume analysis
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const gainNode = audioContext.createGain();

      analyser.fftSize = 256;
      gainNode.gain.value = 2.0;

      source.connect(gainNode);
      gainNode.connect(analyser);

      analyserRef.current = analyser;
      gainNodeRef.current = gainNode;
      audioContextRef.current = audioContext;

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

        // Stop audio context
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }

        // Stop animation
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
          animationRef.current = null;
        }

        const resolvedMime = mediaRecorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        const ext = resolvedMime.includes("mp4") ? "mp4" : "webm";

        // Simulate transcription result
        const mockTranscript =
          "Guten Tag, ich bin hier, um die Medikation für Herrn Meier zu dokumentieren. Er hat heute morgen seine Tabletten pünktlich eingenommen, wie vorgesehen.";

        try {
          const formData = new FormData();
          formData.append("audio", blob, `recording.${ext}`);
          const res = await fetch(`${API_BASE}/api/v1/voice/document`, {
            method: "POST",
            body: formData,
            credentials: "include",
          });
          if (!res.ok) throw new Error(`Upload fehlgeschlagen (${res.status})`);
          // const draft: VoiceDraft = await res.json();
          // Use mock transcript for now
          const draft: VoiceDraft = {
            draftId: Date.now().toString(),
            transcript: mockTranscript,
          };
          setTranscript(mockTranscript);
          setState("done");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload fehlgeschlagen");
          setState("error");
        }
      };

      mediaRecorder.start();
      setState("recording");

      // Start waveform visualization
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const renderFrame = () => {
        if (!analyserRef.current) return;

        animationRef.current = requestAnimationFrame(renderFrame);

        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate volume (RMS) from frequency data
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += ((dataArray[i] ?? 0) / 255) ** 2;
        }
        const rms = Math.sqrt(sum / bufferLength);
        setVolume(rms);
      };

      renderFrame();

      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
      // Auto-stop after MAX_SECONDS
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
    setTranscript("");
    setVolume(0);
    chunksRef.current = [];
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  const remaining = MAX_SECONDS - elapsed;
  const isNearLimit = state === "recording" && elapsed >= WARN_AT_SECONDS;

  // Waveform animation for recording state
  const Waveform = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const draw = () => {
        if (!canvasRef.current) return;

        const { width, height } = canvas;
        const barCount = 100;
        const barWidth = (width - barCount + 1) / barCount;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Skip animation if user prefers reduced motion
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          // Static bar at average height
          const avgHeight = 24;
          for (let i = 0; i < barCount; i++) {
            const x = i * (barWidth + 1);
            const barHeight = avgHeight;
            const y = height / 2 - barHeight / 2;

            // Rainbow stroke
            ctx.strokeStyle = `hsl(${(i * 3.6) % 360}, 100%, 50%)`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y + barHeight);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
          return;
        }

        // Animated bars
        for (let i = 0; i < barCount; i++) {
          const x = i * (barWidth + 1);

          // Base height on volume with random variation for visual interest
          const baseHeight = 8 + volume * 32;
          const variation = Math.sin(Date.now() * 0.005 + i * 0.3) * 4;
          const barHeight = Math.max(8, Math.min(40, baseHeight + variation));

          const y = height / 2 - barHeight / 2;

          // Rainbow stroke (hsl spectrum)
          ctx.strokeStyle = `hsl(${(i * 3.6) % 360}, 100%, 50%)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y + barHeight);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      };

      const interval = setInterval(draw, 60);
      return () => clearInterval(interval);
    }, []);

    return <canvas ref={canvasRef} width={200} height={50} className="mx-auto" />;
  };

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
          <div className="w-28 h-28 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden">
            <MicIcon className="w-12 h-12 text-[var(--brand-ink)]" />
            <div className="absolute inset-0 bg-gradient-radial from-[var(--ai-gradient)] to-transparent opacity-30 animate-pulse" />
            <Waveform />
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

      {state === "uploading" && (
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-28 h-28 rounded-full flex items-center justify-center overflow-hidden">
            <div
              className="w-12 h-12 border-4 border-[var(--ai-gradient)] border-t-transparent rounded-full animate-spin"
              aria-label="Wird verarbeitet"
            />
            <div className="absolute inset-0 bg-gradient-radial from-[var(--ai-gradient)] to-transparent opacity-30 animate-pulse" />
          </div>
          <p className="text-[var(--brand-ink)]">Transkription läuft…</p>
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

      {state === "done" && transcript && (
        <div className="w-full max-w-md">
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            className="w-full min-h-[120px] p-4 border border-gray-300 rounded-lg font-inter text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            aria-label="Transkript bearbeiten"
          />
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={() => {
                onTranscriptReadyRef.current({ draftId: Date.now().toString(), transcript });
                reset();
              }}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
            >
              Speichern
            </button>
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
            >
              Abbrechen
            </button>
          </div>
        </div>
      )}

      {state === "idle" && (
        <p className="text-gray-400 text-sm text-center px-4">
          Mikrofon-Taste drücken, um Aufnahme zu starten
        </p>
      )}

      {state === "done" && (
        <div className="text-center">
          <p className="text-green-600 text-sm font-medium mb-2">Transkript bereit</p>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Neue Aufnahme
          </button>
        </div>
      )}
    </section>
  );
}
