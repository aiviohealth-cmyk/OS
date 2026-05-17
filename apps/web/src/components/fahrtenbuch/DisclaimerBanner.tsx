"use client";

import { useState, useEffect } from "react";
import { AlertTriangle } from "@/components/icons/lucide-compat";

export function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("fahrtenbuch-disclaimer-dismissed");
    setDismissed(saved === "true");
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("fahrtenbuch-disclaimer-dismissed", "true");
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-4 mb-4">
      <div className="flex items-start">
        <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-medium text-amber-800 dark:text-amber-200">
            Nicht Finanzamt-konform
          </h3>
          <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
            Dieses Fahrtenbuch enthält keinen GoBD-zertifizierten Manipulationsschutz und ist nicht
            für steuerliche Zwecke geeignet.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100"
          aria-label="Hinweis ausblenden"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
