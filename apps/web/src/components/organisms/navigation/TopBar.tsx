"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES, clearAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api/client";
import { Logo } from "@/components/atoms/Logo";
import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { DensityToggle } from "@/components/ui/DensityToggle";
import { ModeToggle } from "@/components/organisms/ModeToggle";
import { Bell, Menu, MessageCircle, Users } from "lucide-react";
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
      <header className="h-14 px-4 bg-white dark:bg-[var(--surface-raised)] border-b border-gray-200 dark:border-[var(--surface-overlay)] shrink-0 flex items-center justify-between md:hidden">
        <button
          type="button"
          aria-label="Menü öffnen"
          onClick={onMenuOpen}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors"
        >
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>

        <Link href="/dashboard" className="flex items-center shrink-0">
          <Logo className="h-8 w-auto" variant="product" />
        </Link>

        <button
          type="button"
          aria-label="Benachrichtigungen"
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors"
        >
          <Bell className="w-6 h-6" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop TopBar — hidden on mobile */}
      <header className="h-14 border-b border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-raised)] shrink-0 hidden md:flex">
        {/* Brand Column (260px = Sidebar width) */}
        <div className="w-[260px] shrink-0 flex items-center px-4 border-r border-gray-200 dark:border-[var(--surface-overlay)]">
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
              className="w-full h-9 px-3 rounded-lg bg-gray-100 dark:bg-[var(--surface-sunken)] border border-gray-200 dark:border-[var(--surface-overlay)] text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-[var(--surface-base)] transition-colors flex items-center justify-between"
            >
              <span>Suchen — Klient:innen, Touren …</span>
              <kbd className="text-xs text-gray-400">⌘K</kbd>
            </button>
          </div>

          {/* Action Cluster (right) */}
          <div className="flex items-center gap-2">
            {/* Density Toggle */}
            <DensityToggle />

            {/* Mode Toggle */}
            <ModeToggle />

            {/* Chats with badge */}
            <button
              type="button"
              aria-label="Chats"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors relative"
            >
              <MessageCircle
                className="w-5 h-5 text-gray-600 dark:text-gray-400"
                aria-hidden="true"
              />
              <span className="absolute -top-1 -right-1 min-w-[14px] h-4 px-1 bg-brand-ink rounded-full text-[10px] font-bold text-white dark:text-[var(--surface-raised)] flex items-center justify-center">
                5
              </span>
            </button>

            {/* Community */}
            <button
              type="button"
              aria-label="Community"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
            >
              <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
            </button>

            {/* Notifications with badge */}
            <button
              type="button"
              aria-label="Benachrichtigungen"
              className="relative p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
            >
              <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
              <span className="absolute top-1 right-1 min-w-[14px] h-4 px-1 bg-[var(--color-danger)] rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                3
              </span>
            </button>

            {/* Atmender Ring (KI Trigger) */}
            <AtmenderRing size="md" />

            {/* User Chip */}
            <div className="flex items-center gap-2 p-2 rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-raised)] transition-colors">
              <div className="w-7 h-7 rounded-full bg-brand-slate text-white flex items-center justify-center text-xs font-semibold">
                {initials}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-gray-900 dark:text-[var(--text-primary)]">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{user?.role}</span>
              </div>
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
