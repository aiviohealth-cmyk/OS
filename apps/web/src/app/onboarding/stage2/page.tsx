"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Stage2Page() {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const msg = sessionStorage.getItem("onboarding_toast");
    if (msg) {
      sessionStorage.removeItem("onboarding_toast");
      setToast(msg);
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      {/* Success toast */}
      {toast && (
        // biome-ignore lint/a11y/useSemanticElements: live-region toast has no native HTML equivalent
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-green-600 text-white text-sm font-medium px-4 py-3 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-10 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Einrichtung abschließen
        </h1>
      </header>

      <main className="px-4 py-6 max-w-lg mx-auto flex flex-col items-center text-center">
        <div className="rounded-full bg-green-100 dark:bg-green-900 p-5 mb-5">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-green-600 dark:text-green-400"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 mb-2">
          Zahlung eingerichtet
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-8">
          Ihr SEPA-Mandat wurde erfolgreich bestätigt. Der nächste Schritt folgt
          in Kürze.
        </p>

        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="w-full max-w-xs rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3.5 transition-colors"
        >
          Zum Dashboard
        </button>
      </main>
    </div>
  );
}
