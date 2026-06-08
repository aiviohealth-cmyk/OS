"use client";

import type * as React from "react";
import { Square, HelpCircle, AlertTriangle, Wand2, RefreshCw } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Button } from "./Button";

interface SourceCitation {
  label: string;
  url?: string;
  icon?: React.ReactNode;
}

interface AIStreamingOutputProps {
  content: string;
  confidence?: "high" | "medium" | "low";
  isStreaming: boolean;
  onStop: () => void;
  onRetry: () => void;
  onRephrase: () => void;
  onShowSource?: () => void;
  sources?: SourceCitation[];
  className?: string;
}

const ConfidenceIcon: React.FC<{
  confidence: Exclude<AIStreamingOutputProps["confidence"], "high">;
  onShowSource?: () => void;
}> = ({ confidence, onShowSource }) => {
  if (confidence === "medium") {
    return (
      <button
        type="button"
        onClick={onShowSource}
        className="inline-flex items-center bg-transparent border-none p-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
        aria-label="Quelle anzeigen"
        title="Quelle anzeigen"
      >
        <HelpCircle className="w-3.5 h-3.5 text-gray-500 ml-1" />
      </button>
    );
  }
  if (confidence === "low") {
    return <AlertTriangle className="inline w-3.5 h-3.5 text-orange-500 ml-1" />;
  }
  return null;
};

export const AIStreamingOutput: React.FC<AIStreamingOutputProps> = ({
  content,
  confidence = "high",
  isStreaming,
  onStop,
  onRetry,
  onRephrase,
  onShowSource,
  sources = [],
  className,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Split content into tokens (words/sub-words)
  const tokens = content.split(/(\S+\s*)/).filter(Boolean);

  return (
    <div className={`relative group ${className || ""}`}>
      {/* Streaming Content */}
      <div className="prose prose-sm max-w-none">
        {tokens.map((token, tokenIndex) => {
          const tokenKey = `${tokenIndex}-${token.slice(0, 10).replace(/\s/g, "_")}`;
          return (
            <span
              key={tokenKey}
              className="inline"
              style={{
                transition: "opacity 60ms ease-out",
                opacity: isStreaming ? 0 : 1,
                animation: isStreaming
                  ? `fade-in 60ms ease-out ${tokenIndex * 20}ms forwards`
                  : undefined,
              }}
            >
              {token}
            </span>
          );
        })}
        {/* Streaming Cursor - 1px blinking per Kap.25 */}
        {isStreaming && !prefersReducedMotion && (
          <span
            className="inline-block w-px ml-0.5 align-text-bottom bg-[var(--brand-ink)]"
            style={{
              height: "1.2em",
              animation: "ai-cursor-blink 600ms ease-in-out infinite alternate",
            }}
          />
        )}
        {isStreaming && prefersReducedMotion && (
          <span
            className="inline-block w-px ml-0.5 align-text-bottom bg-[var(--brand-ink)]"
            style={{ height: "1.2em" }}
          />
        )}
      </div>

      {/* Confidence Indicator */}
      {confidence !== "high" && !isStreaming && (
        <span className="inline">
          <ConfidenceIcon confidence={confidence} onShowSource={onShowSource} />
        </span>
      )}

      {/* Low Confidence Banner */}
      {confidence === "low" && !isStreaming && (
        <div className="mt-2 p-2 bg-[#FFF7ED] rounded-md border border-orange-200">
          <AlertTriangle className="w-4 h-4 text-orange-500 inline mr-1" />
          <span className="text-sm text-orange-800">
            Bitte verifizieren — keine ausreichende Datengrundlage
          </span>
        </div>
      )}

      {/* Action Buttons (only when not streaming) */}
      {!isStreaming && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onRetry} className="btn-ai--border">
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Erneut versuchen
          </Button>
          <Button variant="ghost" size="sm" onClick={onRephrase} className="btn-ai--border">
            <Wand2 className="w-3.5 h-3.5 mr-1" />
            Anders formulieren
          </Button>
        </div>
      )}

      {/* Stop Button (only when streaming) */}
      {isStreaming && (
        <button
          type="button"
          onClick={onStop}
          className="absolute top-0 right-0 p-1.5 rounded-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 shadow-sm"
          aria-label="KI-Generierung stoppen"
        >
          <Square className="w-4 h-4 text-[var(--brand-ink)]" fill="currentColor" />
        </button>
      )}

      {/* Source Citations */}
      {!isStreaming && sources.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[var(--gray-200)]">
          <p className="text-xs font-medium text-[var(--gray-500)] mb-2">Quellen</p>
          <div className="flex flex-wrap gap-2">
            {sources.map((source, idx) => {
              const sourceKey = `${idx}-${source.label.replace(/\s/g, "_").slice(0, 20)}`;
              return (
                <a
                  key={sourceKey}
                  href={source.url || "#"}
                  target={source.url ? "_blank" : undefined}
                  rel={source.url ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--gray-100)] hover:bg-[var(--gray-200)] border border-[var(--gray-300)] rounded text-xs text-[var(--gray-700)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
                >
                  {source.icon}
                  <span>{source.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// Kap.25 AI Streaming - CSS animations are in globals.css
