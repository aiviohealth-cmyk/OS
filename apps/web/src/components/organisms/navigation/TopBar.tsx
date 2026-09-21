"use client";

import { Bell, Calendar, Wallet } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { resolveRoleShortcode, SHORTCODE_TO_LABEL } from "@/components/ui/RechteprofilBadge";
import { NotificationPopover } from "@/components/telefonassistenz/NotificationPopover";
import { useState } from "react";

interface TopBarProps {
  onMenuOpen?: () => void;
}

export function TopBar({ onMenuOpen }: TopBarProps) {
  const { user } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);

  const isGeschaeftsfuehrung = user?.role === ROLES.GF;
  const roleShortcode = user?.roleShortcode ?? resolveRoleShortcode(user?.role ?? "");
  const roleLabel = user?.roleLabel ?? SHORTCODE_TO_LABEL[roleShortcode] ?? user?.role ?? "";
  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  return (
    <>
      {/* Mobile TopBar — 56px */}
      <header className="h-14 px-4 bg-white border-b border-[#E5E7EB] shrink-0 flex items-center justify-between md:hidden">
        <button
          type="button"
          aria-label="Menü öffnen"
          onClick={onMenuOpen}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M3 18H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <Link href="/dashboard">
          <img
            src="/logo/orai-care-horizontal-light.svg"
            alt="Orai care"
            className="h-[26px] w-auto"
          />
        </Link>

        <div className="relative">
          <button
            type="button"
            aria-label="Benachrichtigungen"
            onClick={() => setNotifOpen(!notifOpen)}
            className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors relative"
          >
            <Bell className="w-6 h-6" aria-hidden="true" />
            <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-[5px] bg-[#0A0A0F] rounded-full text-[11px] font-semibold text-white flex items-center justify-center tabular-nums">
              3
            </span>
          </button>
          <NotificationPopover open={notifOpen} onClose={() => setNotifOpen(false)} />
        </div>
      </header>

      {/* Desktop TopBar — 56px, fixed */}
      <header className="h-14 fixed top-0 left-0 right-0 bg-white border-b border-[#E5E7EB] z-[50] hidden md:flex items-center">
        {/* Brand Column — 260px, none */}
        <div className="w-[260px] flex-none flex items-center px-6">
          <Link href="/dashboard">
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

        {/* Search Column — centered, max-width 640px */}
        <div className="flex-1 flex justify-center min-w-0 px-6">
          <div className="w-full max-w-[640px]">
            <div className="relative">
              <input
                type="search"
                placeholder="Suchen..."
                className="w-full h-9 rounded-[6px] bg-[#F3F4F6] border border-transparent text-sm text-[#0A0A0F] placeholder-[#9CA3AF] px-3 outline-none transition-colors focus:bg-white focus:border-[#0A0A0F] focus:shadow-[0_0_0_3px_rgba(10,10,15,.12)]"
                aria-label="Suchen"
              />
            </div>
          </div>
        </div>

        {/* Action Cluster */}
        <div className="flex items-center gap-3 pr-6 flex-none">
          {/* Bell with Badge */}
          <div className="relative">
            <button
              type="button"
              aria-label="Benachrichtigungen"
              onClick={() => setNotifOpen(!notifOpen)}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
            >
              <Bell className="w-[18px] h-[18px] text-[#0A0A0F]" aria-hidden="true" />
            </button>
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-[5px] bg-[#0A0A0F] rounded-full text-[11px] font-semibold text-white flex items-center justify-center tabular-nums">
              3
            </span>
            <NotificationPopover open={notifOpen} onClose={() => setNotifOpen(false)} />
          </div>

          {/* Mein Kalender */}
          <button
            type="button"
            aria-label="Mein Kalender"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
          >
            <Calendar className="w-[18px] h-[18px] text-[#0A0A0F]" aria-hidden="true" />
          </button>

          {/* Wallet — ONLY for Geschäftsführung */}
          {isGeschaeftsfuehrung && (
            <button
              type="button"
              aria-label="Wallet"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
            >
              <Wallet className="w-[18px] h-[18px] text-[#0A0A0F]" aria-hidden="true" />
            </button>
          )}

          {/* Divider */}
          <div className="w-px h-6 bg-[#E5E7EB]" aria-hidden="true" />

          {/* User Chip */}
          <div className="flex items-center h-9 rounded-[8px] border border-[#E5E7EB] bg-white pl-1 pr-3 gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#1A1A2E] text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
              {initials}
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[12px] font-semibold text-[#0A0A0F]">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="text-[10px] text-[#6B7280]">{roleLabel}</span>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
