"use client";

import { useAuth } from "@/hooks/useAuth";
import { DashboardSwitcher } from "@/components/organisms/dashboard/DashboardSwitcher";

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

  return <DashboardSwitcher user={user} />;
}
