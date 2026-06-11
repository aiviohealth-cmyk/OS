"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";

export function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Zu Light Mode wechseln" : "Zu Dark Mode wechseln"}
      title={isDark ? "Light Mode aktivieren" : "Dark Mode aktivieren"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="h-11 w-11 inline-flex items-center justify-center rounded-md text-gray-600 dark:text-gray-400 hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0066CC]"
    >
      {isDark ? (
        <Sun aria-hidden="true" className="w-5 h-5" strokeWidth={2} />
      ) : (
        <Moon aria-hidden="true" className="w-5 h-5" strokeWidth={2} />
      )}
    </button>
  );
}
