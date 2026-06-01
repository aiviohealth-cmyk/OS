"use client";

import { DashboardSwitcher } from "@/components/organisms/dashboard/DashboardSwitcher";
import { useAuth } from "@/hooks/useAuth";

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

  return <DashboardSwitcher user={user} />;
}
