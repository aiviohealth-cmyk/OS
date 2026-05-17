"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Info } from "@/components/icons/lucide-compat";

interface DisclaimerModalProps {
  onDismiss: () => void;
}

export function DisclaimerModal({ onDismiss }: DisclaimerModalProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const hasSeen = localStorage.getItem("fahrtenbuch-onboarding-seen");
    if (!hasSeen) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("fahrtenbuch-onboarding-seen", "true");
    setIsVisible(false);
    onDismiss();
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg max-w-md w-full p-6">
        <div className="flex items-center mb-4">
          <AlertTriangle className="h-6 w-6 text-amber-500 mr-2" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Wichtiger Hinweis
          </h2>
        </div>

        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 mb-6">
          <p>
            <strong>Dieses Fahrtenbuch ist nicht Finanzamt-konform.</strong>
          </p>
          <p>
            Es enthält <strong>keinen GoBD-zertifizierten Manipulationsschutz</strong> und darf
            nicht für steuerliche Zwecke verwendet werden.
          </p>
          <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded flex items-start">
            <Info className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
            <p className="text-xs">
              Für eine finanzamttaugliche Lösung wenden Sie sich bitte an Ihren Steuerberater.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="w-full py-2 bg-primary-500 text-white rounded-md hover:bg-primary-600 transition-colors"
        >
          Verstanden
        </button>
      </div>
    </div>
  );
}
