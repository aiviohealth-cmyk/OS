"use client";

import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { type Holding, getHoldings } from "@/lib/api/sub-tenants";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

interface HierarchyDropdownProps {
  compact?: boolean;
}

export function HierarchyDropdown({ compact = false }: HierarchyDropdownProps) {
  const { tenants, activeTenantId, loading: tenantLoading, switchTo: switchTenant } = useTenant();
  const {
    subTenants,
    activeSubTenantId,
    switchTo: switchSubTenant,
    loading: subTenantLoading,
    refreshSubTenants,
  } = useSubTenant();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const isGF = user?.role === ROLES.GF;

  useEffect(() => {
    if (!isGF) return;
    getHoldings()
      .then(setHoldings)
      .catch(() => {});
  }, [isGF]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname change closes dropdown intentionally
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (ref.current && !ref.current.contains(target)) {
        const panel = document.querySelector("[data-hierarchy-dropdown-panel]");
        if (panel?.contains(target)) return;
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const loading = tenantLoading || subTenantLoading;

  const activeTenant = activeTenantId ? tenants.find((t) => t.id === activeTenantId) : null;
  const activeSubTenant = activeSubTenantId
    ? subTenants.find((st) => st.id === activeSubTenantId)
    : null;
  const abbreviation = activeTenant?.name ? getInitials(activeTenant.name) : "PS";
  const orgName = activeTenant?.name ?? "Pflegedienst";
  const locationLabel = activeSubTenant?.name ?? activeTenant?.name ?? "Zentrale";

  // Only show active Teilmandanten — exclude inactive/draft
  const activeSubTenants = subTenants.filter((st) => st.status === "active");

  async function handleSelectTenant(tenantId: string) {
    if (tenantId === activeTenantId && !activeSubTenantId) return;
    setOpen(false);
    setSwitching(true);
    try {
      await switchTenant(tenantId);
      await refreshSubTenants();
    } finally {
      setSwitching(false);
    }
  }

  async function handleSelectSubTenant(subTenantId: string) {
    if (subTenantId === activeSubTenantId) return;
    setOpen(false);
    setSwitching(true);
    try {
      await switchSubTenant(subTenantId);
    } finally {
      setSwitching(false);
    }
  }

  if (loading) {
    return <div className="h-10 w-full bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg" />;
  }

  const showHoldingLevel = isGF && holdings.length > 0;

  return (
    <div className="relative w-full" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Hierarchie auswählen"
        disabled={switching}
        title={compact ? orgName : undefined}
        className={`flex items-center gap-2 w-full rounded-lg hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors disabled:opacity-60 ${
          compact ? "h-12 px-3 py-0" : "px-3 py-2"
        }`}
      >
        <span className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold shrink-0 text-gray-900 dark:text-white">
          {abbreviation}
        </span>
        <div className={`flex-1 text-left min-w-0 ${compact ? "truncate" : ""}`}>
          {compact ? (
            <div
              className="text-sm font-medium truncate text-gray-900 dark:text-[var(--text-primary)]"
              title={!switching ? orgName : undefined}
            >
              {switching ? "Wechselt…" : orgName}
            </div>
          ) : (
            <>
              <div
                className="text-sm font-medium truncate text-gray-900 dark:text-[var(--text-primary)]"
                title={!switching ? orgName : undefined}
              >
                {switching ? "Wechselt…" : orgName}
              </div>
              <div
                className="text-xs text-gray-500 dark:text-gray-400 truncate"
                title={!switching ? locationLabel : undefined}
              >
                {locationLabel}
              </div>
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
          <DropdownPanel
            showHoldingLevel={showHoldingLevel}
            holdings={holdings}
            tenants={tenants}
            activeTenantId={activeTenantId}
            activeSubTenants={activeSubTenants}
            activeSubTenantId={activeSubTenantId}
            onSelectTenant={handleSelectTenant}
            onSelectSubTenant={handleSelectSubTenant}
            onNavigate={() => {
              setOpen(false);
              router.push("/mandanten");
            }}
            triggerRef={ref}
          />,
          document.body
        )}
    </div>
  );
}

function DropdownPanel({
  showHoldingLevel,
  holdings,
  tenants,
  activeTenantId,
  activeSubTenants,
  activeSubTenantId,
  onSelectTenant,
  onSelectSubTenant,
  onNavigate,
  triggerRef,
}: {
  showHoldingLevel: boolean;
  holdings: Holding[];
  tenants: { id: string; name: string }[];
  activeTenantId: string | null;
  activeSubTenants: { id: string; name: string; status: string }[];
  activeSubTenantId: string | null;
  onSelectTenant: (id: string) => void;
  onSelectSubTenant: (id: string) => void;
  onNavigate: () => void;
  triggerRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      role="listbox"
      aria-label="Hierarchie"
      data-hierarchy-dropdown-panel
      tabIndex={0}
      className="fixed z-50 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 max-h-[80vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]"
      style={{ width: "280px", left: "0px", top: "0px" }}
      ref={(node) => {
        if (node && triggerRef.current) {
          const btnRect = triggerRef.current.getBoundingClientRect();
          const dropdownWidth = 280;
          let left = btnRect.left;
          // Keep within viewport horizontally
          if (left + dropdownWidth > window.innerWidth - 8) {
            left = Math.max(8, window.innerWidth - dropdownWidth - 8);
          }
          node.style.left = `${left}px`;
          node.style.top = `${btnRect.bottom + 4}px`;
        }
      }}
    >
      {tenants.length === 0 && (
        <p className="px-4 py-2.5 text-sm text-gray-400 dark:text-gray-500">
          Keine Hierarchie-Einträge gefunden
        </p>
      )}

      {showHoldingLevel
        ? holdings.map((holding) => (
            <div key={holding.id}>
              {/* Holding header — acts as grouping label, not selectable */}
              <div className="flex items-center gap-1.5 px-3 pt-2 pb-1">
                <svg
                  className="w-3 h-3 text-gray-400 dark:text-gray-500 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider truncate">
                  {holding.holdingName ?? holding.name}
                </span>
              </div>
              <TenantList
                tenants={tenants}
                activeTenantId={activeTenantId}
                activeSubTenants={activeSubTenants}
                activeSubTenantId={activeSubTenantId}
                onSelectTenant={onSelectTenant}
                onSelectSubTenant={onSelectSubTenant}
                indented
              />
            </div>
          ))
        : /* No holding level — show Mandanten directly */
          tenants.length > 0 && (
            <TenantList
              tenants={tenants}
              activeTenantId={activeTenantId}
              activeSubTenants={activeSubTenants}
              activeSubTenantId={activeSubTenantId}
              onSelectTenant={onSelectTenant}
              onSelectSubTenant={onSelectSubTenant}
              indented={false}
            />
          )}

      <hr className="my-1 border-gray-100 dark:border-gray-800" />
      <button
        type="button"
        className="w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:bg-[var(--brand-mist)] dark:hover:bg-gray-950 transition-colors"
        onClick={onNavigate}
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
    </div>
  );
}

function TenantList({
  tenants,
  activeTenantId,
  activeSubTenants,
  activeSubTenantId,
  onSelectTenant,
  onSelectSubTenant,
  indented,
}: {
  tenants: { id: string; name: string }[];
  activeTenantId: string | null;
  activeSubTenants: { id: string; name: string; status: string }[];
  activeSubTenantId: string | null;
  onSelectTenant: (id: string) => void;
  onSelectSubTenant: (id: string) => void;
  indented: boolean;
}) {
  const tenantPx = indented ? "pl-6 pr-3" : "px-3";
  const subTenantPx = indented ? "pl-11 pr-3" : "pl-8 pr-3";

  return (
    <>
      {tenants.map((tenant) => {
        const isActive = activeTenantId === tenant.id;
        // Show Teilmandanten only under the currently active Mandant
        // (the API scopes sub-tenants to the current tenant context)
        const visibleSubTenants = isActive ? activeSubTenants : [];

        return (
          <div key={tenant.id}>
            <button
              type="button"
              role="option"
              aria-selected={isActive && !activeSubTenantId}
              onClick={() => onSelectTenant(tenant.id)}
              className={`w-full text-left flex items-center gap-2.5 ${tenantPx} py-2 text-sm transition-colors ${
                isActive && !activeSubTenantId
                  ? "bg-[var(--brand-mist)] dark:bg-gray-950 text-[var(--brand-ink)] dark:text-gray-200 font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="w-5 h-5 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-[9px] font-bold shrink-0 text-gray-900 dark:text-white">
                {getInitials(tenant.name)}
              </span>
              <span className="flex-1 truncate">{tenant.name}</span>
              {isActive && !activeSubTenantId && (
                <svg
                  className="w-3.5 h-3.5 shrink-0 text-[var(--brand-ink)]"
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

            {visibleSubTenants.map((st) => {
              const isSubActive = activeSubTenantId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="option"
                  aria-selected={isSubActive}
                  onClick={() => onSelectSubTenant(st.id)}
                  className={`w-full text-left flex items-center gap-2.5 ${subTenantPx} py-1.5 text-xs transition-colors ${
                    isSubActive
                      ? "bg-[var(--brand-mist)] dark:bg-gray-950 text-[var(--brand-ink)] dark:text-gray-200 font-medium"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSubActive ? "bg-[var(--brand-ink)]" : "bg-gray-300 dark:bg-gray-600"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate">{st.name}</span>
                  {isSubActive && (
                    <svg
                      className="w-3 h-3 shrink-0 text-[var(--brand-ink)]"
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
            })}
          </div>
        );
      })}
    </>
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
