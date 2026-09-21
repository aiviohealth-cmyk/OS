"use client";

import { Logo } from "@/components/atoms/Logo";
import { ModeToggle } from "@/components/organisms/ModeToggle";
import {
  BarChart3,
  Bell,
  CalendarDays,
  Clock,
  Euro,
  FileText,
  LayoutGrid,
  Navigation,
  Settings,
  Stethoscope,
  Users,
} from "@/components/icons/lucide-compat";
import { HierarchyDropdown } from "@/components/molecules/HierarchyDropdown";
import {
  RechteprofilBadge,
  resolveRoleShortcode,
  resolveRoleLabel,
} from "@/components/ui/RechteprofilBadge";
import { useAuth } from "@/hooks/useAuth";
import { clearAuth } from "@/lib/auth";
import { ROLES } from "@/lib/auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Phone as PhoneIcon, User, LogOut } from "lucide-react";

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
        icon: <LayoutGrid className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/mein-tag",
        label: "Mein Tag",
        exact: false,
        icon: <Clock className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/benachrichtigungen",
        label: "Benachrichtigungen",
        exact: false,
        icon: <Bell className="w-5 h-5 flex-shrink-0" />,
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
        icon: <Users className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/planning",
        label: "Touren",
        exact: false,
        icon: <Navigation className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/dokumentation",
        label: "Dokumentation",
        exact: false,
        icon: <FileText className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/mdk-vorbereitung",
        label: "MDK-Vorbereitung",
        exact: false,
        icon: <Stethoscope className="w-5 h-5 flex-shrink-0" />,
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
      //   icon: <Users className="w-5 h-5 flex-shrink-0" />,
      // },
      {
        href: "/dienstplanung",
        label: "Dienstplan",
        exact: false,
        icon: <CalendarDays className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/reporting",
        label: "Reports",
        exact: false,
        icon: <BarChart3 className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Settings className="w-5 h-5 flex-shrink-0" />,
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
        icon: <PhoneIcon className="w-5 h-5 flex-shrink-0" />,
      },
    ],
  },
];

const EXTENDED_NAV_GROUPS: NavGroup[] = [
  ...NAV_GROUPS.slice(0, 2),
  {
    label: "KI-AGENTS",
    items: [
      {
        href: "/telefonassistenz",
        label: "Telefonassistenz",
        exact: false,
        icon: <PhoneIcon className="w-5 h-5 flex-shrink-0" />,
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
      //   icon: <Users className="w-5 h-5 flex-shrink-0" />,
      // },
      {
        href: "/dienstplanung",
        label: "Dienstplan",
        exact: false,
        icon: <CalendarDays className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/abrechnung",
        label: "Abrechnung",
        exact: false,
        icon: <Euro className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/reporting",
        label: "Reports",
        exact: false,
        icon: <BarChart3 className="w-5 h-5 flex-shrink-0" />,
      },
      {
        href: "/settings/mein-pflegedienst",
        label: "Mein Pflegedienst",
        exact: false,
        icon: <Settings className="w-5 h-5 flex-shrink-0" />,
      },
    ],
  },
];

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const drawerRef = useRef<HTMLDivElement>(null);

  const isExtended = user && (user.role === ROLES.GF || user.role === ROLES.PDL);
  const groups = isExtended ? EXTENDED_NAV_GROUPS : NAV_GROUPS;

  const roleMarker = user?.roleShortcode ?? (user?.role ? resolveRoleShortcode(user.role) : null);
  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "?";

  // Close on escape key
  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      {/* Scrim */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-brand-ink/40 z-50 md:hidden"
          onClick={onClose}
          onKeyUp={(e) => e.key === "Enter" && onClose()}
          role="button"
          tabIndex={0}
          aria-label="Navigation schließen"
        />
      )}

      {/* Drawer */}
      <div
        ref={drawerRef}
        className={`fixed top-0 left-0 h-full w-[80%] max-w-[320px] bg-white z-50 md:hidden transform transition-transform duration-240 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <Logo className="h-8 w-auto" variant="product" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Menü schließen"
                className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <svg
                  className="w-6 h-6 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <title>Menü schließen</title>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <HierarchyDropdown />
          </div>

          {/* Navigation */}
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
                          onClick={onClose}
                          className={`flex items-center h-11 px-4 text-sm font-medium transition-colors ${
                            active
                              ? "bg-brand-mist text-brand-ink dark:text-gray-100 border-l-[3px] border-brand-ink"
                              : "text-gray-600 hover:bg-gray-50 border-l-[3px] border-transparent"
                          }`}
                        >
                          {item.icon}
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Footer */}
          <div className="border-t border-gray-200">
            {/* ModeToggle Row */}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Modus</span>
              <ModeToggle />
            </div>

            {/* Profile Row */}
            {user && (
              <div className="px-4 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-brand-ink text-white flex items-center justify-center text-sm font-semibold shrink-0">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user.firstName} {user.lastName}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {user.roleLabel ?? resolveRoleLabel(user.role)}
                      </span>
                      {roleMarker && <RechteprofilBadge role={roleMarker} size="sm" />}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action Links */}
            <div className="border-t border-gray-100">
              <Link
                href="/profil"
                onClick={onClose}
                className="w-full flex items-center gap-3 px-4 h-12 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[var(--surface-sunken)] transition-colors"
              >
                <User className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                <span>Mein Profil</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  clearAuth();
                  router.push("/login");
                }}
                className="w-full flex items-center gap-3 px-4 h-12 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors min-h-[44px]"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                <span>Abmelden</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function isActive(pathname: string | null, href: string, exact: boolean): boolean {
  if (!pathname) return false;
  return exact ? pathname === href : pathname.startsWith(href);
}
