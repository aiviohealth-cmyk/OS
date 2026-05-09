"use client";

import type React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import jsQR from "jsqr";

interface QrCameraProps {
  onScan: (content: string) => void;
  active: boolean;
}

export const QrCamera: React.FC<QrCameraProps> = ({ onScan, active }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert",
    });

    if (code) {
      onScan(code.data);
      return;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [onScan]);

  useEffect(() => {
    if (!active) {
      stopCamera();
      return;
    }

    let cancelled = false;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().then(() => {
            setScanning(true);
            rafRef.current = requestAnimationFrame(tick);
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Kamera nicht verfügbar",
          );
        }
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [active, tick, stopCamera]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 p-6 text-center min-h-[240px]">
        <p className="text-body text-error-600 dark:text-error-400 font-medium">
          Kamera nicht verfügbar
        </p>
        <p className="text-caption text-slate-500 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative rounded-lg overflow-hidden bg-black min-h-[240px]">
      <video
        ref={videoRef}
        playsInline
        muted
        className="w-full h-full object-cover"
        aria-label="Kamera-Vorschau"
      />
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: canvas is not interactive, only used for image processing */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* Scan overlay */}
      {scanning && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-48 h-48 border-2 border-white/70 rounded-lg relative">
            <span className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary-400 rounded-tl-lg" />
            <span className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary-400 rounded-tr-lg" />
            <span className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary-400 rounded-bl-lg" />
            <span className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary-400 rounded-br-lg" />
          </div>
        </div>
      )}

      {!scanning && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-white/40 border-t-white animate-spin rounded-full" />
        </div>
      )}
    </div>
  );
};

QrCamera.displayName = "QrCamera";
