"use client";

import type { MDKResponse } from "@/lib/api/reporting";
import { AIButton } from "@/components/ui/AIButton";
import { Sparkles, ShieldCheck, SquareCheck, Square } from "lucide-react";
import { AIStreamingOutput } from "@/components/atoms/AIStreamingOutput";
interface Props {
  data: MDKResponse;
}

export function MDKScoreCard({ data }: Props) {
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

  const handleAIAnalysis = (text: string) => {
    // AIStreamingOutput handles streaming internally
  };

  const handleStop = () => {
    // Handled by AIStreamingOutput
  };

  const handleRetry = () => {
    // Handled by AIStreamingOutput
  };

  const handleRephrase = () => {
    // Handled by AIStreamingOutput
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-5 shadow-elev-2">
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
        <AIButton onClick={() => handleAIAnalysis("Sample analysis text")} size="sm">
          <Sparkles size={16} /> KI-MDK-Analyse
        </AIButton>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Bereitschaftsscore
          </span>
          <span className={`text-[32px] ${scoreColor}`}>{data.score} %</span>
        </div>
        <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${data.score}%`, height: "10px" }}
            role="progressbar"
            aria-valuenow={data.score}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
          />
        </div>
      </div>

      <div className="mb-4 p-3 bg-[var(--surface-warm-2)] rounded-lg border border-[var(--gray-200)]">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="text-brand-ink" />
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">KI-Analyse</span>
        </div>
        <AIStreamingOutput
          content="Die MDK-Vorbereitung analysiert Ihre aktuellen Pflegedaten und identifiziert Verbesserungspotenziale..."
          confidence="medium"
          isStreaming={false}
          onStop={handleStop}
          onRetry={handleRetry}
          onRephrase={handleRephrase}
        />
        {data.checklist.slice(0, 3).map((item, idx) => (
          <sup
            key={item.label}
            className="inline text-[10px] text-[var(--brand-ink)] no-underline hover:underline cursor-pointer ml-0.5"
            title={item.label}
          >
            [{idx + 1}]
          </sup>
        ))}
      </div>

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
