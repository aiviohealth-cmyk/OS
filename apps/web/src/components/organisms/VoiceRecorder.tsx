"use client";

<<<<<<< HEAD
import { useState, useRef, useCallback } from "react";

type RecorderState = "idle" | "recording" | "uploading" | "done" | "error";

=======
import { useState, useRef, useCallback, useEffect } from "react";
import { API_BASE } from "@/lib/constants";
import { MicIcon } from "@/components/icons/MicIcon";

type RecorderState = "idle" | "recording" | "uploading" | "done" | "error";

const MAX_SECONDS = 300;
const WARN_AT_SECONDS = 270;

>>>>>>> develop
export interface VoiceDraft {
  draftId: string;
  transcript: string;
}

interface VoiceRecorderProps {
  onTranscriptReady: (draft: VoiceDraft) => void;
}

<<<<<<< HEAD
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
=======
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
>>>>>>> develop

export function VoiceRecorder({ onTranscriptReady }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
<<<<<<< HEAD
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        for (const track of stream.getTracks()) track.stop();
        const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType || "audio/webm" });
        await uploadAudio(blob);
      };

      mediaRecorder.start();
      setState("recording");
      setError(null);
    } catch {
      setError("Mikrofon-Zugriff verweigert. Bitte erlauben Sie den Mikrofon-Zugriff.");
      setState("error");
    }
=======
  const [elapsed, setElapsed] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
>>>>>>> develop
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      setState("uploading");
      mediaRecorderRef.current.stop();
    }
  }, []);

<<<<<<< HEAD
  const uploadAudio = async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append("audio", blob, "recording.webm");

      const res = await fetch(`${API_BASE}/api/v1/voice/document`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error(`Upload fehlgeschlagen (${res.status})`);

      const draft: VoiceDraft = await res.json();
      setState("done");
      onTranscriptReady(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload fehlgeschlagen");
      setState("error");
    }
  };
=======
  const startRecording = useCallback(async () => {
    setError(null);
    setElapsed(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
          setState("done");
          onTranscriptReadyRef.current(draft);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload fehlgeschlagen");
          setState("error");
        }
      };

      mediaRecorder.start();
      setState("recording");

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
>>>>>>> develop

  const reset = () => {
    setState("idle");
    setError(null);
<<<<<<< HEAD
    chunksRef.current = [];
  };

=======
    setElapsed(0);
    chunksRef.current = [];
  };

  const remaining = MAX_SECONDS - elapsed;
  const isNearLimit = state === "recording" && elapsed >= WARN_AT_SECONDS;

>>>>>>> develop
  return (
    <section className="flex flex-col items-center gap-6 py-8">
      {(state === "idle" || state === "done") && (
        <button
          type="button"
          onClick={startRecording}
          className="w-28 h-28 rounded-full bg-red-500 flex items-center justify-center shadow-lg active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-red-300"
          aria-label="Aufnahme starten"
        >
          <MicIcon className="w-12 h-12 text-white" />
        </button>
      )}

      {state === "recording" && (
        <>
<<<<<<< HEAD
          <div className="w-28 h-28 rounded-full bg-red-600 animate-pulse flex items-center justify-center shadow-lg">
            <MicIcon className="w-12 h-12 text-white" />
          </div>
          <p className="text-sm text-red-600 font-medium animate-pulse">Aufnahme läuft…</p>
=======
          <div
            className={`w-28 h-28 rounded-full flex items-center justify-center shadow-lg ${isNearLimit ? "bg-orange-500" : "bg-red-600 animate-pulse"}`}
          >
            <MicIcon className="w-12 h-12 text-white" />
          </div>
          <p
            className={`text-sm font-mono font-semibold ${isNearLimit ? "text-orange-600" : "text-red-600"}`}
          >
            {fmtElapsed(elapsed)}
            {isNearLimit && ` — endet in ${remaining}s`}
          </p>
          {!isNearLimit && <p className="text-xs text-gray-400">max. {fmtElapsed(MAX_SECONDS)}</p>}
>>>>>>> develop
          <button
            type="button"
            onClick={stopRecording}
            className="px-10 py-4 bg-gray-900 text-white rounded-2xl font-semibold text-lg active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-gray-400"
            aria-label="Aufnahme stoppen"
          >
            Stopp
          </button>
        </>
      )}

      {state === "uploading" && (
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"
            aria-label="Wird verarbeitet"
          />
          <p className="text-gray-600">Transkription läuft…</p>
        </div>
      )}

      {state === "error" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-red-600">{error}</p>
          <button
            type="button"
            onClick={reset}
            className="px-6 py-3 bg-gray-100 text-gray-800 rounded-xl font-medium active:scale-95 transition-transform"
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

      {state === "done" && (
        <p className="text-green-600 text-sm font-medium">Neue Aufnahme starten?</p>
      )}
    </section>
  );
}
<<<<<<< HEAD

function MicIcon({ className }: { className?: string }) {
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
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}
=======
>>>>>>> develop
