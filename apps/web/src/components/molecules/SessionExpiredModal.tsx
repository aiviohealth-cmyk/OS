"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function SessionExpiredModal() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    function handleSessionExpired() {
      setVisible(true);
    }
    window.addEventListener("session:expired", handleSessionExpired);
    return () => window.removeEventListener("session:expired", handleSessionExpired);
  }, []);

  const isAuthPage =
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/signup") ||
    pathname?.startsWith("/onboarding");

  if (!visible || isAuthPage) return null;

  const returnTo = pathname && pathname !== "/login" ? pathname : undefined;
  const loginHref = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : "/login";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
    >
      <div className="pointer-events-auto w-full max-w-md mx-auto mb-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl p-6 mx-4">
        <h2
          id="session-expired-title"
          className="text-base font-semibold text-gray-900 dark:text-gray-50 mb-1"
        >
          Session abgelaufen
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an.
        </p>
        <a
          href={loginHref}
          className="block w-full text-center bg-[var(--brand-ink)] hover:bg-[var(--brand-slate)] text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
        >
          Neu anmelden
        </a>
      </div>
    </div>
  );
}
