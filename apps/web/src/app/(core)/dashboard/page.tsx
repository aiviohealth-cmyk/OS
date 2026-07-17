"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { PflegekraftDashboard } from "@/components/organisms/dashboard/PflegekraftDashboard";
import { PDLDashboard } from "@/components/organisms/dashboard/PDLDashboard";
import { GFDashboard } from "@/components/organisms/dashboard/GFDashboard";

export default function DashboardPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <p className="text-gray-500 dark:text-gray-400">Laden…</p>
      </div>
    );
  }

  if (!user) return null;

  if (user.role === ROLES.GF) return <GFDashboard />;
  if (user.role === ROLES.PDL) return <PDLDashboard />;
  return <PflegekraftDashboard />;
}
