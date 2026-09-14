"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { UserMenu } from "@/components/organisms/UserMenu";
import { SearchBar } from "@/components/organisms/SearchBar";
import { useKIAssistant } from "@/components/ai/KIAssistantContext";
import { Bell, Menu, MessageCircle, Users, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

interface TopBarProps {
  onMenuOpen?: () => void;
}

export function TopBar({ onMenuOpen }: TopBarProps) {
  const pathname = usePathname();
  const { openAssistant } = useKIAssistant();

  return (
    <>
      {/* Mobile TopBar — 56px, Menu left / Bell right */}
      <header className="h-14 px-4 bg-white dark:bg-[var(--surface-raised)] border-b border-gray-200 dark:border-[var(--surface-overlay)] shrink-0 flex items-center justify-between md:hidden">
        <button
          type="button"
          aria-label="Menü öffnen"
          onClick={onMenuOpen}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors"
        >
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label="Benachrichtigungen"
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors"
        >
          <Bell className="w-6 h-6" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop TopBar — full viewport width, 56px height (Handoff-Baseline), fixed position */}
      <header className="h-[56px] fixed top-0 left-0 right-0 bg-white dark:bg-[var(--surface-raised)] border-b border-gray-200 dark:border-[var(--surface-overlay)] z-[50] hidden md:flex items-center px-6 gap-4">
        {/* Logo - left aligned, 30px height, inline SVG */}
        <div className="flex-shrink-0 w-[calc(var(--sidebar-width)-24px)]">
          <Link href="/dashboard" className="inline-flex items-center">
            <img
              src="/logo/orai-care-horizontal-light.svg"
              alt="Orai care"
              className="h-[30px] w-auto dark:hidden"
            />
            <img
              src="/logo/orai-care-horizontal-dark.svg"
              alt="Orai care"
              className="h-[30px] w-auto hidden dark:block"
            />
          </Link>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex items-center gap-4">
          {/* Full-width Search Input */}
          <SearchBar />

          {/* Action Cluster (right) — gap-3 = 12px per Handoff */}
          <div className="flex items-center gap-3">
            {/* Chats with badge (ink color, not danger) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Chats"
                className="w-11 h-11 flex items-center justify-center rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
              >
                <MessageCircle
                  className="w-5 h-5 text-gray-600 dark:text-gray-400"
                  aria-hidden="true"
                />
              </button>
              <span className="absolute top-1 right-1 min-w-[14px] h-4 px-1 bg-[var(--color-danger)] rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                5
              </span>
            </div>

            {/* Community */}
            <button
              type="button"
              aria-label="Community"
              className="w-11 h-11 flex items-center justify-center rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
            >
              <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
            </button>

            {/* Notifications with badge */}
            <div className="relative">
              <button
                type="button"
                aria-label="Benachrichtigungen"
                className="w-11 h-11 flex items-center justify-center rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
              >
                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
              </button>
              <span className="absolute top-1 right-1 min-w-[14px] h-4 px-1 bg-[var(--color-danger)] rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                3
              </span>
            </div>

            {/* Atmender Ring (KI Trigger) */}
            <div className="relative group">
              <AtmenderRing size="md" onClick={openAssistant} />
              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-medium text-white bg-brand-ink rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                KI-Assistent
              </span>
            </div>

            {/* Divider between AI cluster and User menu */}
            <div className="w-px h-6 bg-gray-200 dark:bg-gray-700" aria-hidden="true" />

            {/* User Profile Dropdown */}
            <UserMenu />
          </div>
        </div>
      </header>
    </>
  );
}
