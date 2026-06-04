"use client";

import type { AuthUser } from "@/lib/auth";
import { PflegekraftDashboard } from "./PflegekraftDashboard";

export function DashboardSwitcher({ user }: { user: AuthUser }) {
  return (
    <div className="flex flex-col min-h-screen">
      <PflegekraftDashboard />
    </div>
  );
}
