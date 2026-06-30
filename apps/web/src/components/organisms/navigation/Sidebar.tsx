"use client";

import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  Navigation,
  ClipboardCheck,
  Pill,
  Map as MapIcon,
  CalendarDays,
  BarChart2,
  UserCog,
  Euro,
  Building2,
  TrendingUp,
} from "lucide-react";
import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import { useTenant } from "@/contexts/TenantContext";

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
      {
        href: "/mein-tag",
        label: "Mein Tag",
        exact: false,
        icon: <CalendarCheck className="w-5 h-5" />,
      },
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
        icon: <Navigation className="w-5 h-5" />,
      },
      {
        href: "/meine-qprs",
        label: "Meine QPRs",
        exact: false,
        icon: <ClipboardCheck className="w-5 h-5" />,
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
        icon: <Pill className="w-5 h-5" />,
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
        icon: <BarChart2 className="w-5 h-5" />,
      },
    ],
  },
  {
    label: "VERWALTUNG",
    items: [
      // Removed: /standorte/nutzerverwaltung route and Mitarbeiter:innen sidebar entry per GRAAAAAA-9015
      // {
      //   href: "/standorte/nutzerverwaltung",
      //   label: "Mitarbeiter:innen",
      //   exact: false,
      //   icon: <UserCog className="w-5 h-5" />,
      // },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/auswertungen",
        label: "Auswertungen",
        exact: false,
        icon: <TrendingUp className="w-5 h-5" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Building2 className="w-5 h-5" />,
      },
    ],
  },
];

// Groups that need separators after them (in collapsed mode)
const GROUPS_WITH_SEPARATOR = ["ÜBERSICHT", "PFLEGE", "PLANUNG"];

const EXTENDED_NAV_GROUPS: NavGroup[] = [
  ...NAV_GROUPS.slice(0, 3),
  {
    label: "VERWALTUNG",
    items: [
      // Removed: /standorte/nutzerverwaltung route and Mitarbeiter:innen sidebar entry per GRAAAAAA-9015
      // {
      //   href: "/standorte/nutzerverwaltung",
      //   label: "Mitarbeiter:innen",
      //   exact: false,
      //   icon: <UserCog className="w-5 h-5" />,
      // },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5" />,
      },
      {
        href: "/auswertungen",
        label: "Auswertungen",
        exact: false,
        icon: <TrendingUp className="w-5 h-5" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Building2 className="w-5 h-5" />,
      },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { activeTenant } = useTenant();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pingMs, setPingMs] = useState<number | null>(null);

  const isExtended = user && (user.role === ROLES.GF || user.role === ROLES.PDL);
  const groups = isExtended ? EXTENDED_NAV_GROUPS : NAV_GROUPS;

  const mandantName = activeTenant?.name || "Pflegedienst Sonne";
  const mandantInitials = getMandantInitials(mandantName);

  const handleMouseEnter = () => {
    setIsExpanded(true);
  };

  const handleMouseLeave = () => {
    setIsExpanded(false);
  };

  // Online status ping
  useEffect(() => {
    const checkStatus = () => {
      const start = performance.now();
      fetch("/health", { method: "HEAD", cache: "no-store" })
        .then((res) => {
          setIsOnline(res.ok);
          setPingMs(Math.round(performance.now() - start));
        })
        .catch(() => {
          setIsOnline(false);
          setPingMs(null);
        });
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside
      className="h-screen sticky top-0 bg-white dark:bg-[var(--surface-raised)] border-r border-gray-200 dark:border-[var(--surface-overlay)] flex flex-col shrink-0 overflow-hidden transition-all duration-200"
      style={{ width: isExpanded ? "240px" : "64px" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Spacer matching fixed TopBar height — content below TopBar */}
      <div className="h-[60px] shrink-0" aria-hidden="true" />

      {/* Mandant section — expanded: HierarchyDropdown; collapsed: avatar (32px) */}
      {isExpanded ? (
        <div className="px-2 pb-2 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
          <HierarchyDropdown />
        </div>
      ) : (
        <div className="h-12 flex items-center justify-center border-b border-gray-200 dark:border-[var(--surface-overlay)]">
          <div
            className="w-8 h-8 rounded-md bg-[var(--brand-blue)] flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer"
            title={mandantName}
          >
            {mandantInitials}
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-400 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent py-3">
        {groups.map((group, index) => (
          <div key={group.label}>
            {/* Group label - only visible when expanded */}
            {isExpanded && (
              <h3
                className={`px-[var(--sidebar-section-padding)] mb-[var(--sidebar-group-spacing)] text-[10px] font-semibold text-[var(--section-header-text)] uppercase tracking-wider ${index > 0 ? "mt-4" : "mt-0"}`}
              >
                {group.label}
              </h3>
            )}
            <ul>
              {group.items.map((item) => {
                const active = isActive(pathname, item.href, item.exact ?? false);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      aria-label={item.label}
                      title={!isExpanded ? item.label : undefined}
                      className={`relative flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--brand-blue)] focus-visible:outline-offset-2 focus-visible:rounded-sm ${
                        isExpanded
                          ? "h-9 px-[var(--sidebar-section-padding)] py-[var(--sidebar-item-spacing)]"
                          : "justify-center px-0 min-h-[44px] py-1.5"
                      } ${
                        active
                          ? "bg-[var(--brand-blue)]/10 text-[var(--brand-blue)] dark:text-[var(--brand-blue)] border-l-[3px] border-[var(--brand-blue)]"
                          : "text-[var(--text-secondary)] dark:text-[var(--gray-500)] hover:bg-[var(--brand-mist)] dark:hover:bg-[var(--surface-overlay)] border-l-[3px] border-transparent"
                      }`}
                    >
                      {!isExpanded && active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-8 bg-[var(--brand-blue)] rounded-r" />
                      )}
                      {item.icon && (
                        <span
                          className={`${!isExpanded ? "mx-auto" : ""} ${isExpanded ? "[\\&>svg]:w-[18px] [\\&>svg]:h-[18px]" : ""} ${active ? "text-[var(--brand-blue)]" : ""}`}
                        >
                          {item.icon}
                        </span>
                      )}
                      {isExpanded && <span className="text-[13px]">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {/* Separator after group if needed (collapsed mode only) */}
            {!isExpanded && GROUPS_WITH_SEPARATOR.includes(group.label) && (
              <div className="mx-3 my-3 border-t border-neutral-200" aria-hidden="true" />
            )}
          </div>
        ))}
      </nav>

      {/* Online Status Indicator */}
      <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-raised)]">
        {isExpanded ? (
          <div className="px-4 py-2 flex items-center gap-1.5">
            <div
              className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`}
            />
            <span className="text-[11px] text-[#9CA3AF] dark:text-gray-500 font-normal">
              {isOnline ? `Online · ${pingMs ?? "..."}ms` : "Offline"}
            </span>
          </div>
        ) : (
          <div className="h-11 flex items-center justify-center">
            <div
              className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`}
            />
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

function getMandantInitials(name: string): string {
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    const firstWord = words[0];
    const secondWord = words[1];
    if (firstWord && secondWord && firstWord[0] && secondWord[0]) {
      return (firstWord[0] + secondWord[0]).toUpperCase();
    }
  }
  return trimmed.slice(0, 2).toUpperCase();
}
