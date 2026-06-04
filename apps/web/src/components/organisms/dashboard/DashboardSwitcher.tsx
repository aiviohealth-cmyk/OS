"use client";

import type { AuthUser } from "@/lib/auth";
import { PflegekraftDashboard } from "./PflegekraftDashboard";
import { GFDashboard } from "./GFDashboard";
import { PDLDashboard } from "./PDLDashboard";

export function DashboardSwitcher({ user }: { user: AuthUser }) {
  const role = user.role;

  if (role === "admin") {
    return (
      <div className="flex flex-col min-h-screen">
        <GFDashboard />
      </div>
    );
  }

  if (role === "coordinator") {
    return (
      <div className="flex flex-col min-h-screen">
        <PDLDashboard />
      </div>
    );
  }

  if (role === "billing") {
    return (
      <div className="flex flex-col min-h-screen">
        <div className="p-4">Abrechnung-Dashboard wird noch implementiert</div>
      </div>
    );
  }

  // Default: caregiver
  return (
    <div className="flex flex-col min-h-screen">
      <PflegekraftDashboard />
    </div>
  );
}
