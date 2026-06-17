"use client";

import { AIButton } from "@/components/ui/AIButton";
import { Sparkle } from "lucide-react";
import type * as React from "react";

interface AIStreamingResponseProps {
  children: React.ReactNode;
  className?: string;
}

export function AIStreamingResponse({ children, className = "" }: AIStreamingResponseProps) {
  return (
    <div
      className={`flex flex-col gap-4 p-6 rounded-xl bg-[var(--surface-warm-2)] shadow-elev-2 ${className}`}
      data-ai-stream="true"
    >
      <div className="flex items-center gap-2 text-[var(--brand-ink)]">
        <Sparkle className="h-5 w-5 text-[var(--brand-ink)]" />
        <span className="font-medium">AI</span>
      </div>
      <div className="text-[var(--brand-slate)] text-body">{children}</div>
      <AIButton size="sm" icon={<Sparkle className="h-4 w-4" />} className="self-start">
        KI-Vorschlag generieren
      </AIButton>
    </div>
  );
}
