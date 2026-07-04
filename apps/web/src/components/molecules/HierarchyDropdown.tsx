"use client";

import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

interface HierarchyDropdownProps {
  compact?: boolean;
}

export function HierarchyDropdown({ compact = false }: HierarchyDropdownProps) {
  const { tenants, activeTenantId, loading: tenantLoading } = useTenant();
  const { subTenants, activeSubTenantId, switchTo, loading: subTenantLoading } = useSubTenant();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname change closes dropdown intentionally
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
    return <div className="h-10 w-64 bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg" />;
  }

  const activeTenant = activeTenantId ? tenants.find((t) => t.id === activeTenantId) : null;
  const activeSubTenant = activeSubTenantId
    ? subTenants.find((st) => st.id === activeSubTenantId)
    : null;
  const abbreviation = activeTenant?.name ? getInitials(activeTenant.name) : "PS";
  const orgName = activeTenant?.name || "Pflegedienst Sonne";
  const location = activeSubTenant?.name || activeTenant?.name || "Zentrale Düsseldorf";

  return (
    <div className="relative w-full" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Hierarchie auswählen"
        className={`flex items-center gap-2 w-full rounded-lg hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors ${
          compact ? "h-12 px-3 py-0" : "px-3 py-2"
        }`}
      >
        <span className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold shrink-0 text-gray-900 dark:text-white">
          {abbreviation}
        </span>
        <div className={`flex-1 text-left min-w-0 ${compact ? "truncate" : ""}`}>
          {compact ? (
            <div className="text-sm font-medium truncate text-gray-900 dark:text-[var(--text-primary)]">
              {orgName}
            </div>
          ) : (
            <>
              <div className="text-sm font-medium truncate text-gray-900 dark:text-[var(--text-primary)]">
                {orgName}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{location}</div>
            </>
          )}
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open &&
        ReactDOM.createPortal(
          <div
            role="listbox"
            aria-label="Hierarchie"
            tabIndex={0}
            className="fixed z-50 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 max-h-96 overflow-y-auto"
            style={{ width: "240px", left: "0px", top: "0px" }}
            ref={(node) => {
              if (node && ref.current) {
                const btnRect = ref.current.getBoundingClientRect();
                node.style.left = `${btnRect.left}px`;
                node.style.top = `${btnRect.bottom + 4}px`;
              }
            }}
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
                    <span className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold shrink-0 text-gray-900 dark:text-white">
                      {getInitials(tenant.name)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{tenant.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {tenant.name}
                      </div>
                    </div>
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
            <button
              type="button"
              className="w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:bg-[var(--brand-mist)] dark:hover:bg-gray-950 transition-colors"
              onClick={() => {
                setOpen(false);
                router.push("/mandanten");
              }}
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
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = words[0];
  const second = words[1];
  if (first && second && first.length > 0 && second.length > 0) {
    return (first.charAt(0) + second.charAt(0)).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
