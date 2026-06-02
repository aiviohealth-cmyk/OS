"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/organisms/navigation/Sidebar";
import { TopBar } from "@/components/organisms/navigation/TopBar";
import { MobileDrawer } from "@/components/organisms/navigation/MobileDrawer";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="flex h-screen bg-white">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <TopBar />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>

      {/* Mobile Drawer */}
      <MobileDrawer isOpen={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)} />
    </div>
  );
}
