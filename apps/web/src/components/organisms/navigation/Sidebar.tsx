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
      {
        href: "/standorte/nutzerverwaltung",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <UserCog className="w-5 h-5" />,
      },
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
      {
        href: "/standorte/nutzerverwaltung",
        label: "Mitarbeiter:innen",
        exact: false,
        icon: <UserCog className="w-5 h-5" />,
      },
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

  const mandantName = activeTenant?.name || "Pflegedienst";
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
      {/*
        App-Chrome Deltas (GRAAAAAA-5869):
        D1: Logo at top of Sidebar (first element)
        D3: Mandantenwahl directly under Logo
        D4: No Profile-Block in Sidebar footer (Profile only in header UserMenu)
      */}
      {/* D1: Logo at top of Sidebar — visible only when expanded */}
      {isExpanded && (
        <div className="h-14 px-4 border-b border-gray-200 dark:border-[var(--surface-overlay)] flex items-center shrink-0">
          <Link href="/dashboard">
            <img
              src="/logo/orai-care-horizontal-light.svg"
              alt="Orai care"
              className="h-8 w-auto dark:hidden"
            />
            <img
              src="/logo/orai-care-horizontal-dark.svg"
              alt="Orai care"
              className="h-8 w-auto hidden dark:block"
            />
          </Link>
        </div>
      )}

      {/* Collapsed state: Ring icon + Mandant Avatar with initials */}
      {!isExpanded && (
        <div className="flex flex-col border-b border-gray-200 dark:border-[var(--surface-overlay)]">
          <div className="h-14 flex items-center justify-center">
            <Link href="/dashboard">
              <img src="/logo/orai-ring.svg" alt="Orai care" className="h-8 w-8" />
            </Link>
          </div>
          <div className="h-10 flex items-center justify-center">
            <div
              className="w-7 h-7 rounded-md bg-[#0066CC] flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer"
              title={mandantName}
            >
              {mandantInitials}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-400 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent py-3">
        {groups.map((group, index) => (
          <div key={group.label}>
            {/* Group label - only visible when expanded */}
            {isExpanded && (
              <h3 className="px-4 mb-1 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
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
                      className={`relative flex items-center gap-3 h-9 transition-colors focus-visible:outline-2 focus-visible:outline-[#0066CC] focus-visible:outline-offset-2 focus-visible:rounded-sm ${
                        isExpanded ? "px-4 py-1.5" : "justify-center px-0"
                      } ${
                        active
                          ? "bg-[#0066CC]/10 text-[#0066CC] dark:text-[#0066CC] border-l-[3px] border-[#0066CC]"
                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] border-l-[3px] border-transparent"
                      }`}
                    >
                      {!isExpanded && active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-8 bg-[#0066CC] rounded-r" />
                      )}
                      {item.icon && (
                        <span
                          className={`${!isExpanded ? "mx-auto" : ""} ${isExpanded ? "[\\&>svg]:w-[18px] [\\&>svg]:h-[18px]" : ""} ${active ? "text-[#0066CC]" : ""}`}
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
          <div className="px-4 py-2 flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`} />
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {isOnline ? `Online · ${pingMs ?? "..."}ms` : "Offline"}
            </span>
          </div>
        ) : (
          <div className="h-11 flex items-center justify-center">
            <div className={`w-2 h-2 rounded-full ${isOnline ? "bg-[#10B981]" : "bg-[#EF4444]"}`} />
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
