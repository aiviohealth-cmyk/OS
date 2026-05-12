"use client";

import { useState } from "react";
import { ScreenshotButton } from "./ScreenshotButton";

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    if (!message.trim()) return;
    setIsSending(true);
    setError(null);
    try {
      const res = await fetch("/api/support-chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim(), screenshot }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
      setMessage("");
      setScreenshot(null);
    } catch {
      setError("Nachricht konnte nicht gesendet werden. Bitte erneut versuchen.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="w-80 rounded-xl bg-white shadow-xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-blue-600 text-white">
            <span className="text-sm font-semibold">Support</span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setSent(false);
                setError(null);
              }}
              className="text-white/80 hover:text-white"
              aria-label="Schließen"
            >
              ✕
            </button>
          </div>
          <div className="p-4 flex flex-col gap-3">
            {sent ? (
              <p className="text-sm text-green-700 text-center py-4">
                Nachricht gesendet. Wir melden uns bald bei Ihnen!
              </p>
            ) : (
              <>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  placeholder="Wie können wir helfen?"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                {screenshot && (
                  <div className="relative">
                    <img
                      src={screenshot}
                      alt=""
                      className="w-full rounded border border-gray-200 max-h-28 object-cover"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => setScreenshot(null)}
                      className="absolute top-1 right-1 bg-white/80 rounded text-xs px-1"
                      aria-label="Screenshot entfernen"
                    >
                      ✕
                    </button>
                  </div>
                )}
                {error && <p className="text-xs text-red-600">{error}</p>}
                <div className="flex items-center justify-between gap-2">
                  <ScreenshotButton onScreenshot={(url) => setScreenshot(url)} />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={isSending || !message.trim()}
                    className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSending ? "Senden…" : "Senden"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setIsOpen((o) => !o);
          setSent(false);
          setError(null);
        }}
        className="w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 flex items-center justify-center transition-colors"
        aria-label="Support-Chat öffnen"
      >
        {isOpen ? (
          <span className="text-lg">✕</span>
        ) : (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
          </svg>
        )}
      </button>
    </div>
  );
}
