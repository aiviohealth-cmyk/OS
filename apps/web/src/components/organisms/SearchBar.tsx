"use client";

// SearchBar — D2 App-Chrome (GRAAAAAA-5869)

export function SearchBar() {
  return (
    <div className="flex-1 flex items-center">
      <div className="w-full h-9 px-4 rounded-lg bg-white dark:bg-[var(--surface-base)] border border-gray-200 dark:border-[var(--surface-overlay)] text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[var(--surface-raised)] transition-colors flex items-center justify-between">
        <input
          type="search"
          placeholder="Suchen — Klient:innen, Touren, Dokumente, Mitarbeiter:innen"
          className="w-full bg-transparent outline-none text-sm placeholder-gray-500 dark:placeholder-gray-400 [&::-webkit-search-decoration]:hidden [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-results-button]:hidden"
          aria-label="Suchen"
          spellCheck={false}
        />
        <kbd className="px-1.5 py-0.5 text-xs font-medium text-gray-500 bg-gray-100 dark:bg-[var(--surface-overlay)] border border-gray-200 dark:border-gray-700 rounded shrink-0 ml-2">
          ⌘ K
        </kbd>
      </div>
    </div>
  );
}
