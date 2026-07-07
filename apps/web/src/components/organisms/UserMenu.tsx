"use client";

import { useAuth } from "@/hooks/useAuth";
import { clearAuth } from "@/lib/auth";
import { useTheme } from "@/components/providers/ThemeProvider";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { LogOut, Sun, Moon, User, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { apiClient } from "@/lib/api/client";

export function UserMenu() {
  const { user } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();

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

  function handleMenuClick() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    setMenuOpen(false);
    const refreshToken =
      typeof window !== "undefined" ? localStorage.getItem("refresh-token") : null;
    if (refreshToken) {
      try {
        await apiClient.post("/api/v1/auth/logout", { refreshToken });
      } catch {}
    }
    clearAuth();
    router.push("/login");
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  const isDark = theme === "dark";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Profil-Menü öffnen"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex items-center gap-2 h-11 pl-1 pr-3 rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-raised)] transition-colors"
      >
        <div className="w-9 h-9 rounded-full bg-brand-slate text-white flex items-center justify-center text-xs font-semibold shrink-0">
          {initials}
        </div>
        <div className="flex flex-col text-left">
          <span className="text-[13px] font-semibold leading-tight text-gray-900 dark:text-[var(--text-primary)]">
            {user?.firstName} {user?.lastName}
          </span>
          <span className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
            {user?.role}
          </span>
        </div>
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 bg-white dark:bg-[var(--surface-raised)] rounded-xl border border-gray-200 dark:border-[var(--surface-overlay)] shadow-lg z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-slate text-white flex items-center justify-center text-sm font-semibold shrink-0">
                {initials}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-[var(--text-primary)]">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user?.role}</p>
              </div>
            </div>
          </div>

          <div className="py-1 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <Link
              href="/profil"
              onClick={handleMenuClick}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[var(--surface-sunken)] transition-colors"
              role="menuitem"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>Mein Profil</span>
            </Link>
            <Link
              href="/settings/mein-pflegedienst"
              onClick={handleMenuClick}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[var(--surface-sunken)] transition-colors"
              role="menuitem"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Einstellungen</span>
            </Link>
          </div>

          <div className="py-1 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <Link
              href="/settings/mein-pflegedienst"
              onClick={() => setMenuOpen(false)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[var(--surface-sunken)] transition-colors"
              role="menuitem"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Einstellungen</span>
            </Link>
          </div>

          <div className="px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isDark ? (
                  <Moon className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                )}
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {isDark ? "Dark Mode" : "Light Mode"}
                </span>
              </div>
              <ToggleSwitch
                checked={isDark}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                id="theme-toggle-menu"
                label=""
              />
            </div>
          </div>

          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Abmelden</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
