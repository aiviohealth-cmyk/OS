"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES, clearAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api/client";
import { Logo } from "@/components/atoms/Logo";
import { Bell, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface TopBarProps {
  onMenuOpen?: () => void;
}

export function TopBar({ onMenuOpen }: TopBarProps) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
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
    <>
      {/* Mobile TopBar — 56px, Menu left / Logo center / Bell right */}
      <header className="h-14 px-4 bg-white border-b border-gray-200 shrink-0 flex items-center justify-between md:hidden">
        <button
          type="button"
          aria-label="Menü öffnen"
          onClick={onMenuOpen}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>

        <Link href="/dashboard" className="flex items-center shrink-0">
          <Logo className="h-8 w-auto" variant="product" />
        </Link>

        <button
          type="button"
          aria-label="Benachrichtigungen"
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <Bell className="w-6 h-6" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop TopBar — hidden on mobile */}
      <header className="h-14 border-b border-gray-200 bg-white shrink-0 hidden md:flex">
        {/* Brand Column (260px = Sidebar width) */}
        <div className="w-[260px] shrink-0 flex items-center px-4 border-r border-gray-200">
          <Link href="/dashboard">
            <Logo className="h-8 w-auto" variant="product" />
          </Link>
        </div>

        {/* Main Column */}
        <div className="flex-1 flex items-center px-4 gap-3">
          {/* Breadcrumb (left) */}
          <div className="hidden md:flex items-center gap-2 text-sm flex-1">
            <Breadcrumb pathname={pathname} />
          </div>

          {/* Command Palette Trigger (center) */}
          <div className="flex-1 max-w-md">
            <button
              type="button"
              aria-label="Schnellsuche öffnen"
              className="w-full h-9 px-3 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-500 hover:bg-gray-200 transition-colors flex items-center justify-between"
            >
              <span>Suchen — Klient:innen, Touren …</span>
              <kbd className="text-xs text-gray-400">⌘K</kbd>
            </button>
          </div>

          {/* Action Cluster (right) */}
          <div className="flex items-center gap-2">
            {/* Chats */}
            <button
              type="button"
              aria-label="Chats"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
                aria-hidden="true"
              >
                <title>Chats</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.002 9.002 0 01-8.864-6.364M3 12c0-4.418 4.03-8 9-8s9 3.582 9 8"
                />
              </svg>
            </button>

            {/* Community */}
            <button
              type="button"
              aria-label="Community"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
                aria-hidden="true"
              >
                <title>Community</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </button>

            {/* Notifications with badge */}
            <button
              type="button"
              aria-label="Benachrichtigungen"
              className="relative p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
                aria-hidden="true"
              >
                <title>Benachrichtigungen</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341A6.002 6.002 0 007 11v3.159c0 .538-.214 1.055-.595 1.436L5 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* Atmender Ring (KI Trigger) */}
            <button
              type="button"
              aria-label="KI-Aktion"
              className="w-10 h-10 rounded-full flex items-center justify-center relative overflow-hidden"
              style={{
                background:
                  "linear-gradient(135deg, #FF006E 0%, #FF4500 14%, #FF9900 28%, #FFD700 42%, #00DD44 56%, #00BBFF 70%, #7B2FFF 85%, #FF006E 100%)",
              }}
            >
              <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-xs font-bold text-brand-ink">
                KI
              </div>
            </button>

            {/* User Avatar Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Nutzermenü öffnen"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="w-9 h-9 rounded-full bg-brand-ink text-white flex items-center justify-center text-sm font-semibold hover:bg-brand-slate transition-colors"
              >
                {initials}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-200 shadow-lg py-1 z-50"
                >
                  {user && (
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    </div>
                  )}
                  <Link
                    href="/settings/mein-pflegedienst"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Einstellungen
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Abmelden
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

function Breadcrumb({ pathname }: { pathname: string | null }) {
  if (!pathname) return null;

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs: Array<{ href: string; label: string }> = [];

  breadcrumbs.push({ href: "/dashboard", label: "Dashboard" });

  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1] || "";
    const label = lastSegment.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
    breadcrumbs.push({ href: pathname, label });
  }

  return (
    <>
      {breadcrumbs.map((crumb, index) => (
        <div key={crumb.href} className="flex items-center">
          {index > 0 && <span className="mx-2 text-gray-300">/</span>}
          {index === breadcrumbs.length - 1 ? (
            <span className="font-semibold text-brand-ink">{crumb.label}</span>
          ) : (
            <Link
              href={crumb.href}
              className="text-gray-600 hover:text-brand-ink transition-colors"
            >
              {crumb.label}
            </Link>
          )}
        </div>
      ))}
    </>
  );
}
