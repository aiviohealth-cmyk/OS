"use client";

import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function HierarchyDropdown() {
  const { tenants, activeTenantId, loading: tenantLoading } = useTenant();
  const { subTenants, activeSubTenantId, switchTo, loading: subTenantLoading } = useSubTenant();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const loading = tenantLoading || subTenantLoading;

  const getDisplayLabel = () => {
    if (activeSubTenantId) {
      return subTenants.find((st) => st.id === activeSubTenantId)?.name || "Teilmandant wählen";
    }
    if (activeTenantId) {
      return tenants.find((t) => t.id === activeTenantId)?.name || "Mandant wählen";
    }
    return "Hierarchie wählen";
  };

  const handleSelect = async (id: string, isSubTenant = false) => {
    if (isSubTenant) {
      await switchTo(id);
    }
    setOpen(false);
  };

  if (loading) {
    return <div className="h-8 w-32 bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg" />;
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Hierarchie auswählen"
        className="flex items-center gap-2 h-8 px-3 rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-raised)] text-sm font-medium text-gray-700 dark:text-[var(--text-primary)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors max-w-[240px]"
      >
        <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" aria-hidden="true" />
        <span className="truncate">{getDisplayLabel()}</span>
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
        <div
          role="listbox"
          aria-label="Hierarchie"
          tabIndex={0}
          className="absolute left-0 top-full mt-1 w-72 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 z-50 max-h-96 overflow-y-auto"
        >
          {tenants.length === 0 ? (
            <p className="px-4 py-2.5 text-sm text-gray-400 dark:text-gray-500">
              Keine Hierarchie-Einträge gefunden
            </p>
          ) : (
            tenants.map((tenant) => (
              <div key={tenant.id}>
                <button
                  key={tenant.id}
                  type="button"
                  role="option"
                  aria-selected={activeTenantId === tenant.id}
                  onClick={() => handleSelect(tenant.id, false)}
                  className={`w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                    activeTenantId === tenant.id
                      ? "bg-[var(--brand-mist)] dark:bg-gray-950 text-[var(--brand-ink)] dark:text-gray-300 font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      activeTenantId === tenant.id
                        ? "bg-[var(--brand-ink)]"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{tenant.name}</span>
                </button>
                {subTenants.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    role="option"
                    aria-selected={activeSubTenantId === st.id}
                    onClick={() => handleSelect(st.id, true)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-2 pl-8 text-sm transition-colors ${
                      activeSubTenantId === st.id
                        ? "bg-[var(--brand-mist)] dark:bg-gray-950 text-[var(--brand-ink)] dark:text-gray-300 font-medium"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        activeSubTenantId === st.id
                          ? "bg-[var(--brand-ink)]"
                          : "bg-gray-300 dark:bg-gray-600"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{st.name}</span>
                  </button>
                ))}
              </div>
            ))
          )}

          {/* Mandantenverwaltung link in footer */}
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
            <span>Mandantenverwaltung</span>
          </Link>
        </div>
      )}
    </div>
  );
}
