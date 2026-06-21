"use client";

import { useAuth } from "@/hooks/useAuth";
import { PflegekraftDashboard } from "@/components/organisms/dashboard/PflegekraftDashboard";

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

  return <PflegekraftDashboard />;
}
