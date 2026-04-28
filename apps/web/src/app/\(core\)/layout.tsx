'use client'

import React from 'react'

interface CoreLayoutProps {
  children: React.ReactNode
}

export default function CoreLayout({ children }: CoreLayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-white dark:bg-slate-900">
      {/* Main content */}
      <main className="flex-1 overflow-y-auto">{children}</main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 sm:hidden">
        <div className="flex justify-around">
          <a
            href="/tours"
            className="flex-1 flex items-center justify-center py-3 text-primary-600 dark:text-primary-400 font-medium text-caption"
          >
            Touren
          </a>
          <a
            href="/docs"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            Dokumentation
          </a>
          <a
            href="/patients"
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            className="flex-1 flex items-center justify-center py-3 text-slate-600 dark:text-slate-400 font-medium text-caption hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            Stammdaten
          </a>
        </div>
      </nav>
    </div>
  )
}
