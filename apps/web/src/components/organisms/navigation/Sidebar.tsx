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
  Euro,
  Building2,
  TrendingUp,
  Phone,
  Calculator,
  UserPlus,
} from "lucide-react";
import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import { useTenant } from "@/contexts/TenantContext";

interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
  icon?: ReactNode;
  badge?: number | string;
  aiStatus?: "active" | "inactive";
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
    label: "VERSORGUNG",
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
      //   icon: <Users className="w-5 h-5" />,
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
  {
    label: "KI-AGENTS",
    items: [
      {
        href: "/telefonassistenz",
        label: "Telefonassistenz",
        exact: false,
        icon: <Phone className="w-5 h-5" />,
        aiStatus: "active",
      },
      {
        href: "#",
        label: "Finanzbuchhaltung",
        exact: false,
        icon: <Calculator className="w-5 h-5" />,
        aiStatus: "active",
      },
      {
        href: "#",
        label: "Onboarding",
        exact: false,
        icon: <UserPlus className="w-5 h-5" />,
        aiStatus: "inactive",
      },
    ],
  },
];

// VERWALTUNG content is identical for both roles since GRAAAAAA-9015 removed the
// GF/PDL-only Mitarbeiter:innen entry, so the extended list is just NAV_GROUPS.
const EXTENDED_NAV_GROUPS: NavGroup[] = NAV_GROUPS;

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { activeTenant } = useTenant();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pingMs, setPingMs] = useState<number | null>(null);

  const isExtended = user && (user.role === ROLES.GF || user.role === ROLES.PDL);
  const groups = isExtended ? EXTENDED_NAV_GROUPS : NAV_GROUPS;

  const mandantName = activeTenant?.name ?? "Pflegedienst";
  const mandantInitials = activeTenant?.name ? getMandantInitials(activeTenant.name) : "PS";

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
      style={{ width: isExpanded ? "var(--sidebar-width)" : "64px" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Spacer matching fixed TopBar height (56px) — content below TopBar */}
      <div className="h-[56px] shrink-0" aria-hidden="true" />

      {/* Mandant section — expanded: HierarchyDropdown; collapsed: avatar (32px) */}
      {isExpanded ? (
        <div className="h-14 flex items-center px-4 border-b border-gray-200 dark:border-[var(--surface-overlay)] overflow-hidden">
          <div className="w-full rounded-lg border border-gray-200 dark:border-[var(--surface-overlay)]">
            <HierarchyDropdown compact />
          </div>
        </div>
      ) : (
        <div className="h-14 flex items-center justify-center border-b border-gray-200 dark:border-[var(--surface-overlay)]">
          <div
            className="w-8 h-8 rounded-md bg-[var(--brand-blue)] flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer"
            title={mandantName}
          >
            {mandantInitials}
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none] [-ms-overflow-style:none]"
        style={{ paddingTop: 0, paddingBottom: 0 }}
      >
        {groups
          .filter((g) => g.items.length > 0)
          .map((group, index) => (
            <div key={group.label}>
              {/* Group label — always rendered, invisible in collapsed as height placeholder */}
              <h3
                className={`px-[var(--sidebar-section-padding)] mb-[var(--sidebar-group-spacing)] text-[10px] font-semibold text-[var(--section-header-text)] uppercase tracking-wider h-[16px] flex items-center ${index > 0 ? "mt-3" : "mt-1"} ${!isExpanded ? "invisible" : ""}`}
              >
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
                        aria-label={item.label}
                        title={!isExpanded ? item.label : undefined}
                        className={`relative flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 focus-visible:rounded-sm ${
                          isExpanded
                            ? "h-11 px-[var(--sidebar-section-padding)] py-[var(--sidebar-item-spacing)]"
                            : "justify-center px-0 min-h-[44px] py-1.5"
                        } ${
                          active && isExpanded
                            ? "bg-[var(--brand-mist)] text-[var(--brand-ink)] border-l-[3px] border-[var(--brand-ink)]"
                            : active
                              ? "bg-[var(--brand-mist)] text-[var(--brand-ink)]"
                              : "text-[var(--text-secondary)] dark:text-[var(--gray-500)] hover:bg-[var(--brand-mist)] dark:hover:bg-[var(--surface-overlay)] border-l-[3px] border-transparent"
                        }`}
                      >
                        {!isExpanded && active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-8 bg-[var(--brand-ink)] rounded-r" />
                        )}
                        {item.icon && (
                          <span
                            className={`${!isExpanded ? "mx-auto relative" : ""} ${isExpanded ? "[\\&>svg]:w-[18px] [\\&>svg]:h-[18px]" : ""} ${active ? "text-[var(--brand-ink)]" : ""}`}
                          >
                            {item.icon}
                            {!isExpanded && group.label === "KI-AGENTS" && item.aiStatus && (
                              <span
                                className={`absolute top-0 right-0 w-2 h-2 rounded-full border-2 border-white dark:border-[var(--surface-raised)] ${
                                  item.aiStatus === "active" ? "bg-[#16A34A]" : "bg-[#9CA3AF]"
                                }`}
                              />
                            )}
                            {!isExpanded && item.badge !== undefined && (
                              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-[var(--brand-ink)] text-white text-[9px] font-semibold leading-none px-1">
                                {item.badge}
                              </span>
                            )}
                          </span>
                        )}
                        {isExpanded && (
                          <>
                            <span className="flex-1 flex items-center gap-2">
                              <span
                                className={`text-[13px] ${active ? "font-semibold" : "font-normal"}`}
                              >
                                {item.label}
                              </span>
                              {group.label === "KI-AGENTS" && item.aiStatus && (
                                <span
                                  className={`flex items-center gap-1.5 text-[10px] ${item.aiStatus === "active" ? "text-[var(--brand-ink)]" : "text-[#9CA3AF]"}`}
                                >
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      item.aiStatus === "active"
                                        ? "bg-[#16A34A] ring-[2px] ring-[rgba(22,163,74,0.15)]"
                                        : "bg-[#9CA3AF]"
                                    }`}
                                  />
                                  {item.aiStatus === "active" ? "Aktiv" : "Inaktiv"}
                                </span>
                              )}
                            </span>
                            {item.badge !== undefined && (
                              <span className="ml-auto min-w-[20px] h-5 flex items-center justify-center rounded-full bg-[var(--brand-ink)] text-white text-[10px] font-semibold leading-none px-1.5">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
      </nav>

      {/* Online Status Indicator — in-flow at bottom (not absolute, so always visible) */}
      <div className="shrink-0 border-t border-gray-200 dark:border-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-raised)]">
        {isExpanded ? (
          <div className="px-4 py-2 flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? "bg-[--color-success]" : "bg-[--color-danger]"}`}
            />
            <span className="text-[11px] text-[#9CA3AF] dark:text-gray-500 font-normal">
              {isOnline ? `Online · ${pingMs ?? "..."}ms` : "Offline"}
            </span>
          </div>
        ) : (
          <div className="px-4 py-2 flex items-center justify-center">
            <div
              className={`w-2 h-2 rounded-full ${isOnline ? "bg-[--color-success]" : "bg-[--color-danger]"}`}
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
