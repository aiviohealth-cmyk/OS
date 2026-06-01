"use client";

import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function TenantSwitcher() {
  const { tenants, activeTenant, loading, switchTo } = useTenant();
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function handleSwitch(tenantId: string) {
    setOpen(false);
    setSwitching(true);
    try {
      await switchTo(tenantId);
    } finally {
      setSwitching(false);
    }
  }

  function handleAddTenant() {
    setOpen(false);
    router.push("/onboarding?from=switcher");
  }

  if (loading) {
    return <div className="h-8 w-32 bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg" />;
  }

  const label = activeTenant?.name ?? "Mandant wählen";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o: boolean) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Mandant wechseln"
        disabled={switching}
        className="flex items-center gap-2 h-8 px-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 max-w-[200px]"
      >
        <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" aria-hidden="true" />
        <span className="truncate">{switching ? "Wechselt…" : label}</span>
        <svg
          className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        // biome-ignore lint/a11y/useSemanticElements: custom dropdown listbox needs div for absolute positioning and theming
        // biome-ignore lint/a11y/useFocusableInteractive: listbox focus is managed by the parent button trigger
        <div
          role="listbox"
          aria-label="Mandanten"
          className="absolute left-0 top-full mt-1 w-64 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 z-50"
        >
          {tenants.length === 0 ? (
            <p className="px-4 py-2.5 text-sm text-gray-400 dark:text-gray-500">
              Keine Mandanten gefunden
            </p>
          ) : (
            tenants.map((t) => {
              return (
                <button
                  key={t.id}
                  type="button"
                  // biome-ignore lint/a11y/useSemanticElements: button with role=option is correct for interactive listbox items
                  role="option"
                  aria-selected={t.id === activeTenant?.id}
                  onClick={() => handleSwitch(t.id)}
                  className={`w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                    t.id === activeTenant?.id
                      ? "bg-[var(--brand-mist)] dark:bg-gray-950 text-[var(--brand-ink)] dark:text-gray-300 font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      t.id === activeTenant?.id
                        ? "bg-[var(--color-info)]"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t.name}</span>
                  {t.id === activeTenant?.id && (
                    <svg
                      className="w-4 h-4 ml-auto shrink-0 text-[var(--brand-ink)]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              );
            })
          )}

          {user && (user.role === ROLES.GF || user.role === ROLES.PDL) && (
            <>
              <hr className="my-1 border-gray-100 dark:border-gray-800" />
              <Link
                href="/verwaltung"
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:bg-[var(--brand-mist)] dark:hover:bg-gray-950 transition-colors"
                onClick={() => setOpen(false)}
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span>Alle Mandanten</span>
              </Link>
            </>
          )}
          <hr className="my-1 border-gray-100 dark:border-gray-800" />
          <button
            type="button"
            onClick={handleAddTenant}
            className="w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:bg-[var(--brand-mist)] dark:hover:bg-gray-950 transition-colors"
          >
            <svg
              className="w-4 h-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            <span>Mandant</span>
          </button>
        </div>
      )}
    </div>
  );
}
