"use client";

import { useState, useEffect, useCallback } from "react";
import { GFDashboard } from "./GFDashboard";
import { PDLDashboard } from "./PDLDashboard";
import { PflegekraftDashboard } from "./PflegekraftDashboard";
import type { AuthUser } from "@/lib/auth";
import { hasRole } from "@/lib/auth";

interface DashboardTab {
  id: string;
  label: string;
  accessible: boolean;
  lockedReason?: string;
}

const LOCKED_REASONS: Record<string, string> = {
  gf: "Kein Zugriff. Nur für Geschäftsführer.",
  pdl: "Kein Zugriff. Nur für Pflegedienstleitung.",
  pflegekraft: "Kein Zugriff.",
  abrechnung: "Kein Zugriff. Nur für Verwaltung.",
  klienten: "Kein Zugriff.",
};

const LS_KEY = "dashboard-active-tab";

function getTabsForUser(user: AuthUser): DashboardTab[] {
  const roles = user.roles ?? [user.role];
  const isGF = roles.includes("admin");
  const isPDL = roles.includes("coordinator");
  const isCaregiverOrHilfe = roles.includes("caregiver") || roles.includes("pflegehilfe");
  const isBilling = roles.includes("billing");

  const tabs: DashboardTab[] = [
    {
      id: "pflegekraft",
      label: "Mein Tag",
      accessible: isCaregiverOrHilfe || isPDL || isGF,
      lockedReason: LOCKED_REASONS.pflegekraft,
    },
    {
      id: "pdl",
      label: "PDL",
      accessible: isPDL || isGF,
      lockedReason: LOCKED_REASONS.pdl,
    },
    {
      id: "gf",
      label: "GF",
      accessible: isGF,
      lockedReason: LOCKED_REASONS.gf,
    },
    {
      id: "abrechnung",
      label: "Abrechnung",
      accessible: isBilling || isGF,
      lockedReason: LOCKED_REASONS.abrechnung,
    },
  ];

  // Max 4 visible tabs: show accessible ones first, then locked until cap
  const accessible = tabs.filter((t) => t.accessible);
  const locked = tabs.filter((t) => !t.accessible);
  const visible = [...accessible, ...locked].slice(0, 4);
  return visible;
}

function getDefaultTab(user: AuthUser, tabs: DashboardTab[]): string {
  const roles = user.roles ?? [user.role];
  // Highest operative role wins as default
  if (roles.includes("coordinator") || roles.includes("admin")) {
    const pdl = tabs.find((t) => t.id === "pdl" && t.accessible);
    if (pdl) return pdl.id;
  }
  if (roles.includes("admin")) {
    const gf = tabs.find((t) => t.id === "gf" && t.accessible);
    if (gf) return gf.id;
  }
  if (roles.includes("billing")) {
    const ab = tabs.find((t) => t.id === "abrechnung" && t.accessible);
    if (ab) return ab.id;
  }
  return tabs.find((t) => t.accessible)?.id ?? tabs[0]?.id ?? "pflegekraft";
}

function DashboardContent({ tabId }: { tabId: string }) {
  if (tabId === "gf") return <GFDashboard />;
  if (tabId === "pdl") return <PDLDashboard />;
  if (tabId === "abrechnung")
    return <div className="p-6 text-slate-500">Abrechnung-Dashboard (coming soon)</div>;
  return <PflegekraftDashboard />;
}

export function DashboardSwitcher({ user }: { user: AuthUser }) {
  const tabs = getTabsForUser(user);
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(LS_KEY);
      if (stored && tabs.some((t) => t.id === stored && t.accessible)) return stored;
    }
    return getDefaultTab(user, tabs);
  });
  const [snackbar, setSnackbar] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LS_KEY, activeTab);
    }
  }, [activeTab]);

  const handleTabClick = useCallback((tab: DashboardTab) => {
    if (tab.accessible) {
      setActiveTab(tab.id);
    } else {
      setSnackbar(tab.lockedReason ?? "Kein Zugriff.");
      setTimeout(() => setSnackbar(null), 3000);
    }
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Tab bar */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabClick(tab)}
            aria-disabled={!tab.accessible}
            aria-label={tab.accessible ? tab.label : `${tab.label} — Kein Zugriff`}
            className={[
              "relative flex items-center gap-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none",
              tab.accessible
                ? activeTab === tab.id
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                : "border-transparent text-slate-400 dark:text-slate-600 cursor-not-allowed",
            ].join(" ")}
          >
            {tab.label}
            {!tab.accessible && (
              <svg
                className="w-3 h-3 shrink-0"
                viewBox="0 0 12 12"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M9 5V4a3 3 0 1 0-6 0v1H2v6h8V5H9ZM5 4a1 1 0 1 1 2 0v1H5V4Z" />
              </svg>
            )}
          </button>
        ))}
      </div>

      {/* Dashboard content */}
      <div className="flex-1">
        <DashboardContent tabId={activeTab} />
      </div>

      {/* Snackbar for locked tab taps */}
      {snackbar && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white text-sm px-4 py-2 rounded-lg shadow-lg">
          {snackbar}
        </div>
      )}
    </div>
  );
}
