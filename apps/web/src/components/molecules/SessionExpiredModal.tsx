"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function SessionExpiredModal() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    function handleSessionExpired() {
      setVisible(true);
    }
<<<<<<< HEAD
    function handleSessionRestored() {
      setVisible(false);
    }
    window.addEventListener("session:expired", handleSessionExpired);
    window.addEventListener("session:restored", handleSessionRestored);
    return () => {
      window.removeEventListener("session:expired", handleSessionExpired);
      window.removeEventListener("session:restored", handleSessionRestored);
    };
  }, []);

  if (!visible) return null;
=======
    window.addEventListener("session:expired", handleSessionExpired);
    return () => window.removeEventListener("session:expired", handleSessionExpired);
  }, []);

  const isAuthPage =
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/signup") ||
    pathname?.startsWith("/onboarding");

  if (!visible || isAuthPage) return null;
>>>>>>> develop

  const returnTo = pathname && pathname !== "/login" ? pathname : undefined;
  const loginHref = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : "/login";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
    >
      <div className="pointer-events-auto w-full max-w-md mx-auto mb-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl p-6 mx-4">
        <h2
          id="session-expired-title"
          className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-1"
        >
          Session abgelaufen
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an.
        </p>
        <a
          href={loginHref}
          className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
        >
          Neu anmelden
        </a>
      </div>
    </div>
  );
}
