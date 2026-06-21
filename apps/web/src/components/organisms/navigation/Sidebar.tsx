"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Sun,
  Users,
  Map as MapIcon,
  FileText,
  ClipboardCheck,
  CalendarDays,
  BarChart3,
  Euro,
  Settings,
} from "lucide-react";
import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";

interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
  icon?: ReactNode;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "ÜBERSICHT",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        exact: true,
        icon: <LayoutDashboard className="w-5 h-5" />,
      },
      { href: "/mein-tag", label: "Mein Tag", exact: false, icon: <Sun className="w-5 h-5" /> },
    ],
  },
  {
    label: "PFLEGE",
    items: [
      {
        href: "/klienten",
        label: "Klient:innen",
        exact: false,
        icon: <Users className="w-5 h-5" />,
      },
      {
        href: "/meine-touren",
        label: "Meine Touren",
        exact: false,
        icon: <MapIcon className="w-5 h-5" />,
      },
      {
        href: "/meine-qprs",
        label: "Meine QPRs",
        exact: false,
        icon: <FileText className="w-5 h-5" />,
      },
    ],
  },
  {
    label: "PLANUNG",
    items: [
      {
        href: "/verordnungen",
        label: "Verordnungen",
        exact: false,
        icon: <ClipboardCheck className="w-5 h-5" />,
      },
      {
        href: "/tourenplanung",
        label: "Tourenplanung",
        exact: false,
        icon: <MapIcon className="w-5 h-5" />,
      },
      {
        href: "/dienstplanung",
        label: "Dienstplanung",
        exact: false,
        icon: <CalendarDays className="w-5 h-5" />,
      },
      {
        href: "/plan-ist",
        label: "PLAN IST",
        exact: false,
        icon: <BarChart3 className="w-5 h-5" />,
      },
    ],
  },
  {
    label: "VERWALTUNG",
    items: [
      {
        href: "/standorte/nutzerverwaltung",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <Users className="w-5 h-5" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Settings className="w-5 h-5" />,
      },
      {
        href: "/auswertungen",
        label: "Auswertungen",
        exact: false,
        icon: <BarChart3 className="w-5 h-5" />,
      },
    ],
  },
];

const EXTENDED_NAV_GROUPS: NavGroup[] = [
  ...NAV_GROUPS.slice(0, 3),
  {
    label: "VERWALTUNG",
    items: [
      {
        href: "/standorte/nutzerverwaltung",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <Users className="w-5 h-5" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Settings className="w-5 h-5" />,
      },
      {
        href: "/auswertungen",
        label: "Auswertungen",
        exact: false,
        icon: <BarChart3 className="w-5 h-5" />,
      },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isExtended = user && (user.role === ROLES.GF || user.role === ROLES.PDL);
  const groups = isExtended ? EXTENDED_NAV_GROUPS : NAV_GROUPS;

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  return (
    <aside className="w-[var(--sidebar-width)] h-screen sticky top-0 bg-white dark:bg-[var(--surface-raised)] border-r border-gray-200 dark:border-[var(--surface-overlay)] flex flex-col shrink-0">
      {/* 
        App-Chrome Deltas (GRAAAAAA-5869):
        D1: Logo at top of Sidebar (first element)
        D3: Mandantenwahl directly under Logo
        D4: No Profile-Block in Sidebar footer (Profile only in header UserMenu)
      */}
      {/* D1: Logo at top of Sidebar */}
      <div className="h-14 px-4 border-b border-gray-200 dark:border-[var(--surface-overlay)] flex items-center shrink-0">
        <Link href="/dashboard">
          <img src="/logo.png" alt="AIvio care" className="h-8 w-auto" />
        </Link>
      </div>

      {/* D3: Mandantenwahl under Logo */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
        <HierarchyDropdown />
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <h3 className="px-4 mb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {group.label}
            </h3>
            <ul>
              {group.items.map((item) => {
                const active = isActive(pathname, item.href, item.exact ?? false);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 h-11 px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 focus-visible:rounded-sm ${
                        active
                          ? "bg-brand-mist text-brand-ink dark:text-gray-100 border-l-[3px] border-brand-ink"
                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] border-l-[3px] border-transparent"
                      }`}
                    >
                      {item.icon && <span className="shrink-0">{item.icon}</span>}
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function isActive(pathname: string | null, href: string, exact: boolean): boolean {
  if (!pathname) return false;
  return exact ? pathname === href : pathname.startsWith(href);
}
