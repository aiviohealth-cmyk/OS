"use client";

import type { AuthUser } from "@/lib/auth";
import { GFDashboard } from "./GFDashboard";
import { PDLDashboard } from "./PDLDashboard";
import { PflegekraftDashboard } from "./PflegekraftDashboard";

function getDashboardForRole(user: AuthUser): string {
  const roles = user.roles ?? [user.role];
  if (roles.includes("admin")) return "gf";
  if (roles.includes("coordinator")) return "pdl";
  if (roles.includes("billing")) return "abrechnung";
  return "pflegekraft";
}

function DashboardContent({ role }: { role: string }) {
  if (role === "gf") return <GFDashboard />;
  if (role === "pdl") return <PDLDashboard />;
  if (role === "abrechnung")
    return <div className="p-6 text-gray-500">Abrechnung-Dashboard (coming soon)</div>;
  return <PflegekraftDashboard />;
}

export function DashboardSwitcher({ user }: { user: AuthUser }) {
  const role = getDashboardForRole(user);
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1">
        <DashboardContent role={role} />
      </div>
    </div>
  );
}
