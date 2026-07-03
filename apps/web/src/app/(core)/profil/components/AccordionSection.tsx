"use client";

import { ChevronDown } from "lucide-react";
import type * as React from "react";

interface AccordionSectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  expanded: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}

export function AccordionSection({
  id,
  title,
  icon,
  expanded,
  onToggle,
  children,
}: AccordionSectionProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="w-full flex items-center gap-3 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 cursor-pointer min-h-[44px]"
        aria-expanded={expanded}
        aria-controls={`accordion-panel-${id}`}
      >
        <span className="shrink-0">{icon}</span>
        <span className="flex-1 text-base font-semibold text-[var(--brand-ink)]">{title}</span>
        <ChevronDown
          className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-200 ${
            expanded ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      <section
        id={`accordion-panel-${id}`}
        aria-labelledby={`accordion-header-${id}`}
        className={`grid transition-all duration-200 ${
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 pt-0">{children}</div>
        </div>
      </section>
    </div>
  );
}

export function AccordionHeader({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-between mb-4">{children}</div>;
}
