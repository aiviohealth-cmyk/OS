"use client";

import type { MDKResponse } from "@/lib/api/reporting";
import { AIButton } from "@/components/ui/AIButton";
import { Sparkles, ShieldCheck, Square, SquareCheck } from "lucide-react";
import { Checkbox } from "@/components/ui/Checkbox";
import { useState } from "react";

interface Props {
  data: MDKResponse;
}

export function MDKScoreCard({ data }: Props) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [confidence, setConfidence] = useState<"low" | "medium" | "high">("medium");

  const scoreColor =
    data.score >= 90
      ? "text-[var(--color-success)]"
      : data.score >= 70
        ? "text-[var(--color-warning)]"
        : "text-[var(--color-danger)]";
  const barColor =
    data.score >= 90
      ? "bg-[var(--color-success)]"
      : data.score >= 70
        ? "bg-[var(--color-warning)]"
        : "bg-[var(--color-danger)]";

  const handleAIAnalysis = async () => {
    setIsStreaming(true);
    setStreamedText("");
    setConfidence("low");

    const sampleText =
      "Die MDK-Vorbereitung analysiert Ihre aktuellen Pflegedaten und identifiziert Verbesserungspotenziale...";
    const words = sampleText.split(" ");

    for (let i = 0; i < words.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 60));
      setStreamedText((prev) => prev + (i > 0 ? " " : "") + words[i]);

      if (i < words.length * 0.3) setConfidence("low");
      else if (i < words.length * 0.7) setConfidence("medium");
      else setConfidence("high");
    }

    setIsStreaming(false);
  };

  const handleStop = () => {
    setIsStreaming(false);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-900/40 flex items-center justify-center text-xl flex-shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              MDK-Vorbereitungs-Report
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Stand: {new Date(data.lastUpdated).toLocaleDateString("de-DE")}
            </p>
          </div>
        </div>
        {isStreaming ? (
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex items-center gap-2 px-4 py-2 h-[36px] min-h-[44px] bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          >
            <Square size={16} className="fill-current" /> Stop
          </button>
        ) : (
          <AIButton onClick={handleAIAnalysis} size="sm">
            <Sparkles size={16} /> KI-MDK-Analyse
          </AIButton>
        )}
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Bereitschaftsscore
          </span>
          <span className={`text-lg font-bold ${scoreColor}`}>{data.score} %</span>
        </div>
        <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${data.score}%` }}
            role="progressbar"
            aria-valuenow={data.score}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
          />
        </div>
      </div>

      {(isStreaming || streamedText) && (
        <div className="mb-4 p-3 bg-[var(--surface-warm-2)] rounded-lg border border-[var(--gray-200)]">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-brand-ink" />
            <span className="text-xs font-medium text-gray-500">
              {isStreaming ? "KI-Analyse läuft..." : "KI-Analyse abgeschlossen"}
            </span>
            {!isStreaming && streamedText && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  confidence === "low"
                    ? "bg-gray-100 text-gray-600"
                    : confidence === "medium"
                      ? "bg-[var(--color-warning)] bg-opacity-20 text-[var(--color-warning)]"
                      : "bg-[var(--color-success)] bg-opacity-20 text-[var(--color-success)]"
                }`}
              >
                {confidence === "low" ? "Niedrig" : confidence === "medium" ? "Mittel" : "Hoch"}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {isStreaming ? streamedText : streamedText}
            {isStreaming && (
              <span className="inline-block w-[1px] h-4 ml-0.5 bg-brand-ink animate-pulse" />
            )}
            {!isStreaming &&
              data.checklist.slice(0, 3).map((item, idx) => (
                <sup
                  key={item.label}
                  className="inline text-[10px] text-[var(--brand-ink)] no-underline hover:underline cursor-pointer ml-0.5"
                  title={item.label}
                >
                  [{idx + 1}]
                </sup>
              ))}
          </p>
        </div>
      )}

      <ul className="space-y-2">
        {data.checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-sm">
            {item.done ? (
              <SquareCheck size={20} className="text-[var(--color-success)] flex-shrink-0" />
            ) : (
              <Square size={20} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
            )}
            <span
              className={
                item.done ? "text-gray-700 dark:text-gray-300" : "text-gray-400 dark:text-gray-500"
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
