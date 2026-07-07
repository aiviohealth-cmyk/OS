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
      {/* Desktop Sidebar - fixed position, overlay approach */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Main Content Area - margin-left fixed at 64px (collapsed width) for overlay approach */}
      <div className="flex-1 flex flex-col min-w-0" style={{ marginLeft: "64px" }}>
        {/* Top Bar — desktop header + mobile header */}
        <TopBar onMenuOpen={() => setMobileDrawerOpen(true)} />

        {/* Main Content — pt-[60px] for header, pb-16 on mobile to clear the BottomTabBar */}
        <main className="flex-1 overflow-y-auto pt-[60px] pb-16 md:pb-0 page-enter">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      <MobileDrawer isOpen={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)} />

      {/* Bottom Tab Bar — mobile only */}
      <BottomTabBar />
    </div>
  );
}
