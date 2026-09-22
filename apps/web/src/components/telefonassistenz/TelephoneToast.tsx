"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";

interface TelephoneToastData {
  id: string;
  message: string;
  type: "mechanical" | "folgeschritt";
  action?: { label: string; onClick: () => void };
}

let toastListeners: Array<(toasts: TelephoneToastData[]) => void> = [];
let toastQueue: TelephoneToastData[] = [];

export function showTelephoneToast(toast: Omit<TelephoneToastData, "id"> & { id?: string }) {
  const id = toast.id ?? crypto.randomUUID();
  const duration = toast.action ? 6000 : 4000;
  const entry: TelephoneToastData = { ...toast, id };
  toastQueue = [...toastQueue, entry];
  for (const fn of toastListeners) fn(toastQueue);
  setTimeout(() => {
    toastQueue = toastQueue.filter((t) => t.id !== id);
    for (const fn of toastListeners) fn(toastQueue);
  }, duration);
}

export function TelephoneToastContainer() {
  const [toasts, setToasts] = useState<TelephoneToastData[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    toastListeners.push(setToasts);
    return () => {
      toastListeners = toastListeners.filter((fn) => fn !== setToasts);
    };
  }, []);

  if (!mounted || toasts.length === 0) return null;

  return createPortal(
    <div className="fixed right-6 bottom-[104px] max-sm:left-2 max-sm:right-2 max-sm:bottom-24 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto min-h-[44px] rounded-[8px] p-[10px_16px] bg-[#0A0A0F] text-white shadow-[0_4px_12px_rgba(10,10,15,.25)] flex items-center gap-[10px] animate-in slide-in-from-right-2 fade-in duration-200 max-sm:w-full"
        >
          {toast.type === "mechanical" ? (
            <Check className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
          ) : (
            <div
              className="w-[3px] h-[18px] shrink-0 rounded-full"
              style={{
                background:
                  "linear-gradient(180deg, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF)",
                opacity: 0.8,
              }}
              aria-hidden="true"
            />
          )}
          <span className="text-[13px] font-medium leading-[1.4] flex-1">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={toast.action.onClick}
              className="text-[13px] font-semibold text-white underline underline-offset-2 hover:opacity-80 shrink-0"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>,
    document.body
  );
}

export { Check };
