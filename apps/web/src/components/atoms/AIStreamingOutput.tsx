"use client";

import { RefreshCw, Square, HelpCircle, AlertTriangle, Wand2 } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Button } from "./Button";

interface AIStreamingOutputProps {
  content: string;
  confidence?: "high" | "medium" | "low";
  isStreaming: boolean;
  onStop: () => void;
  onRetry: () => void;
  onRephrase: () => void;
  onSourceClick?: () => void;
  className?: string;
}

export const AIStreamingOutput: React.FC<AIStreamingOutputProps> = ({
  content,
  confidence = "high",
  isStreaming,
  onStop,
  onRetry,
  onRephrase,
  onSourceClick,
  className,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Split content into tokens (words/sub-words) — stable for keying during append-only streaming
  const tokens = content.split(/(\S+\s*)/).filter(Boolean);

  return (
    <div className={`relative group${className ? ` ${className}` : ""}`}>
      {/* Streaming Content */}
      <div className="prose prose-sm max-w-none">
        {tokens.map((token, idx) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: tokens are append-only during streaming; index is stable
            key={idx}
            className="inline"
            style={
              prefersReducedMotion
                ? { opacity: 1 }
                : {
                    opacity: 0,
                    animation: "fadeIn 60ms ease-out forwards",
                    animationDelay: `${idx * 20}ms`,
                  }
            }
          >
            {token}
          </span>
        ))}

        {/* Streaming Cursor: 1px x 1.2em, brand-ink, 600ms ease-in-out infinite alternate */}
        {isStreaming && (
          <span
            className="inline-block w-px ml-0.5 align-text-bottom bg-brand-ink"
            style={{
              height: "1.2em",
              ...(prefersReducedMotion
                ? { opacity: 1 }
                : { animation: "aiCursor 600ms ease-in-out infinite alternate" }),
            }}
          />
        )}
      </div>

      {/* Medium Confidence: help-circle 14px, gray-500, click -> source sheet */}
      {confidence === "medium" && !isStreaming && (
        <button
          type="button"
          onClick={onSourceClick}
          className="inline ml-1 text-gray-500 hover:text-gray-700"
          aria-label="Quelle anzeigen"
        >
          <HelpCircle className="inline w-3.5 h-3.5" />
        </button>
      )}

      {/* Low Confidence Banner: alert-triangle, #FFF7ED bg */}
      {confidence === "low" && !isStreaming && (
        <div className="mt-2 p-2 bg-[#FFF7ED] rounded-md border border-orange-200 flex items-center gap-1">
          <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0" />
          <span className="text-sm text-orange-800">
            Die Aussage hat eine geringe Zuverlässigkeit.
          </span>
        </div>
      )}

      {/* Stop Button (streaming only) — Pill, border gray-300, NO rainbow */}
      {isStreaming && (
        <button
          type="button"
          onClick={onStop}
          className="absolute top-0 right-0 flex items-center gap-1 px-3 py-1 rounded-full border border-gray-300 bg-white dark:bg-gray-800 shadow-sm"
          aria-label="KI-Generierung stoppen"
        >
          <Square className="w-4 h-4 text-brand-ink" fill="currentColor" />
        </button>
      )}

      {/* Recovery Buttons (after stream) — both Pill with Rainbow-Border */}
      {!isStreaming && content.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="rounded-full"
            style={{
              border: "2px solid transparent",
              backgroundImage:
                "linear-gradient(white, white), linear-gradient(135deg, #FF006E, #FF4500, #00BBFF)",
              backgroundOrigin: "border-box",
              backgroundClip: "padding-box, border-box",
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Erneut versuchen
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRephrase}
            className="rounded-full"
            style={{
              border: "2px solid transparent",
              backgroundImage:
                "linear-gradient(white, white), linear-gradient(135deg, #FF006E, #FF4500, #00BBFF)",
              backgroundOrigin: "border-box",
              backgroundClip: "padding-box, border-box",
            }}
          >
            <Wand2 className="w-3.5 h-3.5 mr-1" />
            Anders formulieren
          </Button>
        </div>
      )}
    </div>
  );
};
