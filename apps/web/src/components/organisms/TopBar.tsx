"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES, clearAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api/client";
import { Logo } from "@/components/atoms/Logo";
import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { ModeToggle } from "@/components/organisms/ModeToggle";
import { useDensity, type DensityMode } from "@/contexts/DensityContext";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface TopBarProps {
  onMobileMenuClick?: () => void;
}

const DENSITY_LABELS: Record<DensityMode, string> = {
  compact: "Kompakt",
  comfortable: "Standard",
  spacious: "Großzügig",
};

const DENSITY_MODES: DensityMode[] = ["compact", "comfortable", "spacious"];

export function TopBar({ onMobileMenuClick }: TopBarProps) {
  const { user } = useAuth();
  const { density, setDensity, isMobile } = useDensity();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [densityMenuOpen, setDensityMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const densityMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!densityMenuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (densityMenuRef.current && !densityMenuRef.current.contains(e.target as Node)) {
        setDensityMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [densityMenuOpen]);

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
    <header className="h-16 bg-white shrink-0 flex px-6 gap-4">
      {/* Brand Column (260px = Sidebar width) - empty per BG v1.0.17 */}
      <div className="w-[260px] shrink-0 flex items-center border-r border-gray-200" />

      {/* Main Column */}
      <div className="flex-1 flex items-center gap-3">
        {/* Command Palette Trigger (center) */}
        <div className="flex-1 max-w-md">
          <button
            type="button"
            aria-label="Schnellsuche öffnen"
            className="w-full h-10 px-4 rounded-lg bg-white border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors flex items-center justify-between"
          >
            <span>Suchen — Klient:innen, Touren, Dokumente, Mitarbeiter:innen</span>
            <kbd className="text-xs text-gray-400">K</kbd>
          </button>
        </div>

        {/* Action Cluster (right) */}
        <div className="flex items-center gap-2">
          {/* Action buttons - 44x44 touch target per BG v1.0.17 */}
          <button
            type="button"
            aria-label="Chats"
            className="relative w-11 h-11 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.002 9.002 0 01-8.864-6.364M3 12c0-4.418 4.03-8 9-8s9 3.582 9 8"
              />
            </svg>
            <span className="absolute top-1 right-1 w-4 h-4 bg-[var(--color-danger)] rounded-full text-[10px] text-white flex items-center justify-center font-semibold">
              3
            </span>
          </button>

          <button
            type="button"
            aria-label="Community"
            className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Benachrichtigungen"
            className="relative w-11 h-11 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341A6.002 6.002 0 007 11v3.159c0 .538-.214 1.055-.595 1.436L5 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute top-1 right-1 w-4 h-4 bg-[var(--color-danger)] rounded-full text-[10px] text-white flex items-center justify-center font-semibold">
              2
            </span>
          </button>

          <AtmenderRing size="md" />

          {/* User Avatar - pill shape per BG v1.0.17 */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Nutzermenü öffnen"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="h-11 pl-1 pr-3 rounded-full bg-brand-ink text-white flex items-center gap-2 hover:bg-brand-slate transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-white text-brand-ink flex items-center justify-center text-sm font-semibold">
                {initials}
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[13px] font-semibold leading-tight">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="text-[11px] text-gray-400 leading-tight">{user?.role}</span>
              </div>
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
  );
}
