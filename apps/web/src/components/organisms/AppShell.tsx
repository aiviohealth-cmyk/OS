"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/organisms/navigation/Sidebar";
import { TopBar } from "@/components/organisms/navigation/TopBar";
import { MobileDrawer } from "@/components/organisms/navigation/MobileDrawer";
import { BottomTabBar } from "@/components/organisms/navigation/BottomTabBar";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="flex h-screen bg-white dark:bg-[var(--surface-base)]">
      {/* Desktop Sidebar - fixed/absolute overlay approach: content does NOT shift on hover */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Main Content Area - md:ml-[64px] for fixed sidebar overlay */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-[64px]">
        {/* Top Bar — desktop header + mobile header */}
        <TopBar onMenuOpen={() => setMobileDrawerOpen(true)} />

        {/* Main Content — pt-0 (TopBar fixed at top, Sidebar spacer handles alignment) */}
        <main className="flex-1 overflow-y-auto pt-0 pb-16 md:pb-0 page-enter">{children}</main>
      </div>

      {/* Mobile Drawer */}
      <MobileDrawer isOpen={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)} />

      {/* Bottom Tab Bar — mobile only */}
      <BottomTabBar />
    </div>
  );
}
