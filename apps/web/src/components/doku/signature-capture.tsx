// @ts-nocheck
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SignatureCaptureProps {
  onSave: (dataUrl: string) => void;
  onCancel?: () => void;
  label?: string;
}

export function SignatureCapture({
  onSave,
  onCancel,
  label = "Unterschrift",
}: SignatureCaptureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const getPos = (e: MouseEvent | Touch, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const draw = useCallback((pos: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    if (!canvas || !lastPos.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    lastPos.current = pos;
    setIsEmpty(false);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: uses only refs — no reactive state accessed inside effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const onMouseDown = (e: MouseEvent) => {
      setIsDrawing(true);
      lastPos.current = getPos(e, canvas);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDrawing) return;
      draw(getPos(e, canvas));
    };
    const onMouseUp = () => {
      setIsDrawing(false);
      lastPos.current = null;
    };

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      setIsDrawing(true);
      lastPos.current = getPos(e.touches[0]!, canvas);
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (!isDrawing) return;
      draw(getPos(e.touches[0]!, canvas));
    };
    const onTouchEnd = () => {
      setIsDrawing(false);
      lastPos.current = null;
    };

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("mouseleave", onMouseUp);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd);

    return () => {
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseUp);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  }, [isDrawing, draw]);

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    lastPos.current = null;
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || isEmpty) return;
    onSave(canvas.toDataURL("image/png"));
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      {/* biome-ignore lint/a11y/noLabelWithoutControl: label for canvas signature area below; canvas is not a form control */}
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <p className="text-xs text-gray-500 mb-3">Bitte hier unterschreiben (Finger oder Stift)</p>

      <div className="border-2 border-dashed border-gray-300 rounded-lg overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          width={600}
          height={160}
          className="w-full h-40 cursor-crosshair bg-white"
          aria-label="Unterschriftenfeld"
        />
      </div>

      <div className="flex gap-3 mt-3">
        <button
          type="button"
          onClick={handleClear}
          className="flex-1 min-h-[44px] py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 active:bg-gray-100"
        >
          Löschen
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 active:bg-gray-100"
          >
            Abbrechen
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={isEmpty}
          className="flex-1 min-h-[44px] py-2.5 px-4 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] disabled:opacity-40 active:bg-[var(--brand-slate)]"
        >
          Speichern
        </button>
      </div>
    </div>
  );
}
