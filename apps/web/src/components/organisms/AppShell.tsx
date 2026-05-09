"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
<<<<<<< HEAD
import { clearAuth } from "@/lib/auth";
=======
import { clearAuth, ROLES } from "@/lib/auth";
import { apiClient } from "@/lib/api/client";
import { TenantSwitcher } from "@/components/molecules/TenantSwitcher";
>>>>>>> develop

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", exact: true },
  { href: "/tours", label: "Touren", exact: false },
  { href: "/planning", label: "Planung", exact: false },
  { href: "/docs", label: "Doku", exact: false },
  { href: "/kv", label: "KV", exact: false },
  { href: "/vertraege", label: "Verträge", exact: false },
  { href: "/leistungsnachweise", label: "LN", exact: false },
<<<<<<< HEAD
  { href: "/patients", label: "Stamm", exact: false },
  { href: "/mitarbeitende", label: "MA", exact: false },
  { href: "/aufgaben", label: "Aufgaben", exact: false },
=======
  { href: "/abrechnung", label: "Abrechnung", exact: false },
  { href: "/patients", label: "Stamm", exact: false },
  { href: "/mitarbeitende", label: "MA", exact: false },
>>>>>>> develop
];

const MOBILE_NAV_ITEMS = [
  { href: "/dashboard", label: "Start", exact: true },
  { href: "/tours", label: "Touren", exact: false },
  { href: "/planning", label: "Planung", exact: false },
  { href: "/docs", label: "Doku", exact: false },
  { href: "/patients", label: "Stamm", exact: false },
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

<<<<<<< HEAD
  function handleLogout() {
    setMenuOpen(false);
=======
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
>>>>>>> develop
    clearAuth();
    router.push("/login");
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shrink-0">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center shrink-0">
          <img src="/logo.png" alt="AIvio Health" className="h-8 w-auto" />
        </Link>

<<<<<<< HEAD
=======
        {/* Tenant Switcher — visible for GF/PDL roles */}
        {user && (user.role === ROLES.GF || user.role === ROLES.PDL) && (
          <div className="ml-3 shrink-0">
            <TenantSwitcher />
          </div>
        )}

>>>>>>> develop
        {/* Desktop Navigation */}
        <nav
          aria-label="Hauptnavigation"
          className="hidden md:flex items-center gap-0.5 flex-1 justify-center px-4"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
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
            className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            {initials}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-50"
            >
              {user && (
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
<<<<<<< HEAD
                  <p className="text-xs text-slate-400 mt-0.5 capitalize">{user.role}</p>
=======
                  <p className="text-xs text-slate-400 mt-0.5">{user.role}</p>
>>>>>>> develop
                </div>
              )}
              <Link
                href="/settings/mein-pflegedienst"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Mein Pflegedienst
              </Link>
              <Link
                href="/settings/billing"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Abrechnung
              </Link>
              <Link
<<<<<<< HEAD
                href="/aufgaben"
=======
                href="/mitarbeitende"
>>>>>>> develop
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
<<<<<<< HEAD
                Aufgaben
              </Link>
              {user?.role === "admin" && (
                <Link
                  href="/nutzerverwaltung"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Nutzerverwaltung
                </Link>
              )}
=======
                Mitarbeitende
              </Link>
              <Link
                href="/reporting"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Reporting
              </Link>
>>>>>>> develop
              <hr className="my-1 border-slate-100 dark:border-slate-800" />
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
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 md:hidden z-30"
      >
        <div className="flex justify-around">
          {MOBILE_NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex-1 flex items-center justify-center py-3 font-medium text-xs min-w-[44px] transition-colors ${
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                }`}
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
