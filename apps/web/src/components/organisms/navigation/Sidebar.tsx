"use client";

import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import { Logo } from "@/components/atoms/Logo";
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
  UserCheck,
  Truck,
} from "lucide-react";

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
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/mitarbeitende",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <UserCheck className="w-5 h-5" />,
      },
      {
        href: "/fuhrpark",
        label: "Fuhrpark",
        exact: false,
        icon: <Truck className="w-5 h-5" />,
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
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/mitarbeitende",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <UserCheck className="w-5 h-5" />,
      },
      {
        href: "/fuhrpark",
        label: "Fuhrpark",
        exact: false,
        icon: <Truck className="w-5 h-5" />,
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
      {/* Logo - per BG v1.0.17 */}
      <div className="h-14 px-4 flex items-center shrink-0">
        <Logo className="h-8 w-auto" variant="product" />
      </div>

      {/* Tenant Picker - per BG v1.0.17 */}
      <div className="h-[44px] px-4 border-b border-gray-200 dark:border-[var(--surface-overlay)] flex items-center shrink-0">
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
                          ? "bg-brand-mist text-brand-ink border-l-[3px] border-brand-ink"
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

      {/* User Profile Footer - per BG v1.0.17 */}
      <div className="mt-auto px-4 pb-4 pt-2 border-t border-gray-200 dark:border-[var(--surface-overlay)]">
        {user && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-brand-ink text-white flex items-center justify-center text-sm font-semibold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-[var(--text-primary)] truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500 truncate">{user.role}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function isActive(pathname: string | null, href: string, exact: boolean): boolean {
  if (!pathname) return false;
  return exact ? pathname === href : pathname.startsWith(href);
}
