"use client";

import { useDemoMode } from "@/hooks/useDemoMode";
import { useState } from "react";
import { DemoExitModal } from "./DemoExitModal";

export function DemoBanner() {
  const isDemo = useDemoMode();
  const [exitOpen, setExitOpen] = useState(false);

  if (!isDemo) return null;

  return (
    <>
      <output
        aria-label="Demosystem-Hinweis"
        className="w-full bg-amber-500 text-amber-950 flex items-center justify-between gap-3 px-4 py-2 text-sm font-semibold sticky top-0 z-50"
      >
        <div className="flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span className="hidden sm:inline text-xs">
            Demosystem — Musterdaten, keine echten Daten
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExitOpen(true)}
          className="shrink-0 rounded-md bg-amber-950 text-amber-50 px-3 py-1 text-xs font-semibold hover:bg-amber-900 active:bg-amber-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-950 focus-visible:ring-offset-1"
        >
          Demo beenden
        </button>
      </output>

      <DemoExitModal open={exitOpen} onClose={() => setExitOpen(false)} />
    </>
  );
}
