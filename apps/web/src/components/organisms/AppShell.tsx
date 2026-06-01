"use client";

import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import { useAuth } from "@/hooks/useAuth";
import { apiClient } from "@/lib/api/client";
import { ROLES, clearAuth } from "@/lib/auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

// HAUPTMENÜ EINGEFROREN — Board-Entscheidung 2026-05-11 (GRAAAAAA-1739). Keine weiteren Einträge ohne explizite Board-Freigabe.
const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", exact: true },
  { href: "/klienten", label: "Klienten", exact: false },
  { href: "/planning", label: "Tourenplanung", exact: false },
  { href: "/dienstplanung", label: "Dienstplanung", exact: false },
  { href: "/pdl-cockpit", label: "PDL Cockpit", exact: false },
  { href: "/abrechnung", label: "Abrechnung", exact: false },
  { href: "/reporting", label: "Auswertungen", exact: false },
  {
    href: "/settings/mein-pflegedienst",
    label: "Mein Pflegedienst",
    exact: false,
  },
];

// Extended navigation for GF/PDL roles
const EXTENDED_NAV_ITEMS = [...NAV_ITEMS, { href: "/fuhrpark", label: "Fuhrpark", exact: false }];

const MOBILE_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", exact: true },
  { href: "/klienten", label: "Klienten", exact: false },
  { href: "/planning", label: "Tourenplanung", exact: false },
  { href: "/dienstplanung", label: "Dienstplanung", exact: false },
  { href: "/mein-tag", label: "Mein Tag", exact: false },
];

// Extended mobile navigation for GF/PDL roles
const EXTENDED_MOBILE_NAV_ITEMS = [
  ...MOBILE_NAV_ITEMS,
  { href: "/standorte", label: "Standorte", exact: false },
  { href: "/fuhrpark", label: "Fuhrpark", exact: false },
];

function isActive(pathname: string | null, href: string, exact: boolean): boolean {
  if (!pathname) return false;
  return exact ? pathname === href : pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    const refreshToken =
      typeof window !== "undefined" ? localStorage.getItem("refresh-token") : null;
    if (refreshToken) {
      try {
        await apiClient.post("/api/v1/auth/logout", { refreshToken });
      } catch {
        // always clear local state regardless of server response
      }
    }
    clearAuth();
    router.push("/login");
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shrink-0">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center shrink-0">
          <img src="/logo.png" alt="AIvio Health" className="h-8 w-auto" />
        </Link>

        {/* Unified Hierarchy Dropdown — replaces TenantSwitcher and StandortSelector */}
        {user && (user.role === ROLES.GF || user.role === ROLES.PDL) && (
          <div className="ml-3 shrink-0">
            <HierarchyDropdown />
          </div>
        )}

        {/* Desktop Navigation */}
        <nav
          aria-label="Hauptnavigation"
          className="hidden md:flex items-center gap-0.5 flex-1 justify-center px-4"
        >
          {(user && (user.role === ROLES.GF || user.role === ROLES.PDL)
            ? EXTENDED_NAV_ITEMS
            : NAV_ITEMS
          ).map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-brand-ink text-white dark:bg-brand-slate dark:text-white"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                } min-h-touch min-w-touch`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Profile Dropdown */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open: boolean) => !open)}
            aria-label="Nutzermenü öffnen"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-brand-ink text-white text-sm font-semibold hover:bg-brand-slate transition-colors min-h-touch min-w-touch"
          >
            {initials}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 z-50"
            >
              {user && (
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-50 truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{user.role}</p>
                </div>
              )}
              <Link
                href="/settings/mein-pflegedienst"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors min-h-touch min-w-touch"
              >
                Mein Pflegedienst
              </Link>
              <Link
                href="/standorte/nutzerverwaltung"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Nutzerverwaltung
              </Link>
              <hr className="my-1 border-gray-100 dark:border-gray-800" />
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
              >
                Abmelden
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>

      {/* Bottom Navigation — mobile only */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 md:hidden z-30"
      >
        <div className="flex justify-around">
          {(user && (user.role === ROLES.GF || user.role === ROLES.PDL)
            ? EXTENDED_MOBILE_NAV_ITEMS
            : MOBILE_NAV_ITEMS
          ).map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex-1 flex items-center justify-center py-3 font-medium text-xs min-w-[44px] transition-colors ${
                  active
                    ? "text-brand-ink dark:text-brand-ink"
                    : "text-gray-600 dark:text-gray-400 hover:text-brand-ink dark:hover:text-brand-ink"
                } min-h-touch min-w-touch`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
