"use client";

import { useAuth } from "@/hooks/useAuth";
<<<<<<< HEAD
import { GFDashboard } from "@/components/organisms/dashboard/GFDashboard";
import { PDLDashboard } from "@/components/organisms/dashboard/PDLDashboard";
import { PflegekraftDashboard } from "@/components/organisms/dashboard/PflegekraftDashboard";
=======
import { ROLES } from "@/lib/auth";
import { GFDashboard } from "@/components/organisms/dashboard/GFDashboard";
import { PDLDashboardPlaceholder } from "@/components/organisms/dashboard/PDLDashboardPlaceholder";
import { PflegekraftDashboardPlaceholder } from "@/components/organisms/dashboard/PflegekraftDashboardPlaceholder";
>>>>>>> develop

export default function DashboardPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-slate-500 dark:text-slate-400">Laden…</p>
      </div>
    );
  }

  if (!user) return null;

<<<<<<< HEAD
  // DB roles: admin=GF, coordinator=PDL, caregiver=Pflegekraft
  if (user.role === "admin") return <GFDashboard />;
  if (user.role === "coordinator") return <PDLDashboard />;
  return <PflegekraftDashboard />;
=======
  if (user.role === ROLES.GF) return <GFDashboard />;
  if (user.role === ROLES.PDL) return <PDLDashboardPlaceholder />;
  return <PflegekraftDashboardPlaceholder />;
>>>>>>> develop
}
