"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { Bell, Wallet, Calendar, Globe } from "@/components/icons/lucide-compat";

interface BottomTabBarProps {
  onFabClick?: () => void;
}

type TabItem =
  | { href: string; label: string; icon: ReactNode; isFab?: false }
  | { href: string; label: string; isFab: true };

const TAB_ITEMS: TabItem[] = [
  {
    href: "/meldungen",
    label: "Meldungen",
    icon: <Bell className="w-5 h-5" aria-hidden="true" />,
  },
  {
    href: "/telefonassistenz/wallet",
    label: "Wallet",
    icon: <Wallet className="w-5 h-5" aria-hidden="true" />,
  },
  { href: "#", label: "Neu", isFab: true },
  {
    href: "/mein-kalender",
    label: "Kalender",
    icon: <Calendar className="w-5 h-5" aria-hidden="true" />,
  },
  {
    href: "/community",
    label: "Community",
    icon: <Globe className="w-5 h-5" aria-hidden="true" />,
  },
];

export function BottomTabBar({ onFabClick }: BottomTabBarProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Untere Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-white border-t border-gray-200 z-40"
      style={{ paddingBottom: "16px" }}
    >
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr 1fr 1fr" }}>
        {TAB_ITEMS.map((item) => {
          if (item.isFab) {
            return (
              <div key={item.label} className="relative flex items-center justify-center">
                <div className="absolute -top-5">
                  <AtmenderRing size="sm" onClick={onFabClick} className="animate-breathing-ring" />
                </div>
              </div>
            );
          }

          const active =
            pathname === item.href || (item.href !== "#" && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center h-full gap-0 transition-colors ${
                active ? "text-brand-ink" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <div className="flex items-center justify-center w-10 h-10">{item.icon}</div>
              <span
                className={`text-[11px] leading-none ${active ? "font-semibold" : "font-medium"}`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
