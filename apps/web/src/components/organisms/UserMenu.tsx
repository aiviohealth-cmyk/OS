"use client";

import { useAuth } from "@/hooks/useAuth";
import { clearAuth } from "@/lib/auth";
import { useDensity } from "@/contexts/DensityContext";
import { useTheme } from "@/components/providers/ThemeProvider";
import { LogOut, Sun, Moon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { apiClient } from "@/lib/api/client";

const DENSITY_OPTIONS = [
  { id: "compact", label: "Kompakt" },
  { id: "comfortable", label: "Komfortabel" },
  { id: "spacious", label: "Geräumig" },
] as const;

export function UserMenu() {
  const { user } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { density, setDensity } = useDensity();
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
          {/* User info header */}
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

          {/* Density selection */}
          <div className="px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Ansicht
            </p>
            <div className="flex gap-1">
              {DENSITY_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="menuitem"
                  onClick={() => setDensity(option.id)}
                  className={`flex-1 py-1.5 text-xs rounded-lg transition-colors ${
                    density === option.id
                      ? "bg-brand-ink text-white font-semibold"
                      : "bg-gray-100 dark:bg-[var(--surface-sunken)] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[var(--surface-base)]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme toggle */}
          <div className="px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <button
              type="button"
              role="menuitem"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-full flex items-center gap-3 py-1 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>
          </div>

          {/* Logout */}
          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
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
