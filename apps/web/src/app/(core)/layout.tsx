"use client";

import type React from "react";

interface CoreLayoutProps {
  children: React.ReactNode;
}

export default function CoreLayout({ children }: CoreLayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-white dark:bg-slate-900">
      <main className="flex-1 overflow-y-auto">{children}</main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 sm:hidden">
        <div className="flex justify-around overflow-x-auto">
          <a
            href="/tours"
            className="flex-1 flex items-center justify-center py-3 text-primary-600 dark:text-primary-400 font-medium text-caption min-w-[60px]"
          >
            Touren
          </a>
          <a
            href="/planning"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[60px]"
          >
            Planung
          </a>
          <a
            href="/docs"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[60px]"
          >
            Doku
          </a>
          <a
            href="/kv"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[44px]"
          >
            KV
          </a>
          <a
            href="/vertraege"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[60px]"
          >
            Verträge
          </a>
          <a
            href="/leistungsnachweise"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[44px]"
          >
            LN
          </a>
          <a
            href="/patients"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-w-[60px]"
          >
            Stamm
          </a>
        </div>
      </nav>
    </div>
  );
}
