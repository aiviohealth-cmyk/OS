"use client";

import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import { Logo } from "@/components/atoms/Logo";
import { RechteprofilBadge } from "@/components/ui/RechteprofilBadge";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Sun,
  Bell,
  Users,
  Map as MapIcon,
  FileText,
  ClipboardCheck,
  UserCheck,
  CalendarDays,
  Euro,
  BarChart3,
  Settings,
  Truck,
  Clock,
  TreePalm,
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
      {
        href: "/benachrichtigungen",
        label: "Benachrichtigungen",
        exact: false,
        icon: <Bell className="w-5 h-5" />,
      },
    ],
  },
  {
    label: "PFLEGEPROZESS",
    items: [
      {
        href: "/klienten",
        label: "Klient:innen",
        exact: false,
        icon: <Users className="w-5 h-5" />,
      },
      { href: "/planning", label: "Touren", exact: false, icon: <MapIcon className="w-5 h-5" /> },
      {
        href: "/dokumentation",
        label: "Dokumentation",
        exact: false,
        icon: <FileText className="w-5 h-5" />,
      },
      {
        href: "/mdk-vorbereitung",
        label: "MDK-Vorbereitung",
        exact: false,
        icon: <ClipboardCheck className="w-5 h-5" />,
      },
    ],
  },
  {
    label: "VERWALTUNG",
    items: [
      {
        href: "/mitarbeitende",
        label: "Mitarbeiter",
        exact: false,
        icon: <UserCheck className="w-5 h-5" />,
      },
      {
        href: "/dienstplanung",
        label: "Dienstplan",
        exact: false,
        icon: <CalendarDays className="w-5 h-5" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/reporting",
        label: "Reports",
        exact: false,
        icon: <BarChart3 className="w-5 h-5" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Einstellungen",
        exact: false,
        icon: <Settings className="w-5 h-5" />,
      },
    ],
  },
];

const EXTENDED_NAV_GROUPS: NavGroup[] = [
  ...NAV_GROUPS.slice(0, 2),
  {
    label: "VERWALTUNG",
    items: [
      {
        href: "/mitarbeitende",
        label: "Mitarbeiter",
        exact: false,
        icon: <UserCheck className="w-5 h-5" />,
      },
      {
        href: "/dienstplanung",
        label: "Dienstplan",
        exact: false,
        icon: <CalendarDays className="w-5 h-5" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/reporting",
        label: "Reports",
        exact: false,
        icon: <BarChart3 className="w-5 h-5" />,
      },
      { href: "/fuhrpark", label: "Fuhrpark", exact: false, icon: <Truck className="w-5 h-5" /> },
      {
        href: "/settings/mein-pflegedienst",
        label: "Einstellungen",
        exact: false,
        icon: <Settings className="w-5 h-5" />,
      },
    ],
  },
];

function mapRoleToMarker(role: string): "GF" | "PDL" | "PFK" | "PHK" | "VW" {
  const roleMap: Record<string, "GF" | "PDL" | "PFK" | "PHK" | "VW"> = {
    admin: "GF",
    coordinator: "PDL",
    caregiver: "PFK",
    pflegehilfe: "PHK",
    billing: "VW",
  };
  return roleMap[role] || "VW";
}

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isExtended = user && (user.role === ROLES.GF || user.role === ROLES.PDL);
  const groups = isExtended ? EXTENDED_NAV_GROUPS : NAV_GROUPS;

  const roleMarker = user ? mapRoleToMarker(user.role) : null;

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  return (
    <aside className="w-[var(--sidebar-width)] h-screen sticky top-0 bg-white dark:bg-[var(--surface-raised)] border-r border-gray-200 dark:border-[var(--surface-overlay)] flex flex-col shrink-0">
      {/* Tenant Picker Header - 44px height */}
      <div className="h-[44px] px-4 border-b border-gray-200 dark:border-[var(--surface-overlay)] flex items-center">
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

      {/* Schnellinfos Section — BG v1.0.16 Kap.06 */}
      <div className="px-4 pb-4 border-t border-gray-200 dark:border-[var(--surface-overlay)]">
        <h3 className="mb-2 text-xs font-bold text-gray-500 uppercase tracking-[0.08em]">
          Schnellinfos
        </h3>
        <div className="flex flex-col gap-1">
          {/* Zeitkonto Card — BG v1.0.16 Kap.06: 44px row height, hover elevation */}
          <button
            type="button"
            className="h-11 px-3 flex items-center justify-between rounded hover:bg-brand-mist transition-all duration-120 ease-out cursor-pointer w-full hover:shadow-elev-1 focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 focus-visible:rounded-sm"
            aria-label="Zeitkonto öffnen"
          >
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-700 dark:text-gray-300" />
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                Zeitkonto
              </span>
            </div>
            <span className="text-[13px] font-semibold text-brand-ink">+12:30 h</span>
          </button>

          {/* Urlaub Card */}
          <button
            type="button"
            className="h-11 px-3 flex items-center justify-between rounded hover:bg-brand-mist transition-all duration-120 ease-out cursor-pointer w-full hover:shadow-elev-1 focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 focus-visible:rounded-sm"
            aria-label="Urlaub öffnen"
          >
            <div className="flex items-center gap-2">
              <TreePalm className="w-4 h-4 text-gray-700 dark:text-gray-300" />
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                Urlaub
              </span>
            </div>
            <span className="text-[13px] font-semibold text-brand-ink">14/28 Tage</span>
          </button>
        </div>
      </div>

      {/* Footer with User Info */}
      <div className="p-4 border-t border-gray-200 dark:border-[var(--surface-overlay)]">
        {user && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-brand-ink text-white dark:text-[var(--surface-raised)] flex items-center justify-center text-sm font-semibold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-[var(--text-primary)] truncate">
                {user.firstName} {user.lastName}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{user.role}</span>
                {roleMarker && <RechteprofilBadge role={roleMarker} size="sm" />}
              </div>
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
