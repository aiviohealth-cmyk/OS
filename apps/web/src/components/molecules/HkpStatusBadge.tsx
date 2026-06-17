"use client";

import { apiClient } from "@/lib/api/client";
import { useEffect, useState } from "react";

export interface HkpStatus {
  hasHkp: boolean;
  status: "gruen" | "gelb" | "rot";
  laufzeitBis?: string;
  daysUntilExpiry?: number;
}

interface HkpStatusBadgeProps {
  patientId: string;
  size?: "sm" | "md" | "lg";
}

export function HkpStatusBadge({ patientId, size = "md" }: HkpStatusBadgeProps) {
  const [hkpStatus, setHkpStatus] = useState<HkpStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchHkpStatus() {
      try {
        const result = await apiClient.get<HkpStatus>(
          `/api/v1/stammdaten/patients/${patientId}/hkp-status`
        );
        setHkpStatus(result);
      } catch {
        setError("HKP-Status konnte nicht geladen werden.");
      } finally {
        setIsLoading(false);
      }
    }

    if (patientId) {
      fetchHkpStatus();
    }
  }, [patientId]);

  if (isLoading) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full ${
          size === "sm" ? "px-2 py-0.5" : size === "md" ? "px-3 py-1" : "px-4 py-1.5"
        } bg-gray-100 animate-pulse`}
      >
        <div
          className={`rounded-full ${
            size === "sm" ? "w-2 h-2" : size === "md" ? "w-2.5 h-2.5" : "w-3 h-3"
          } bg-gray-300`}
        />
        <span
          className={`text-gray-500 ${
            size === "sm" ? "text-xs" : size === "md" ? "text-sm" : "text-base"
          }`}
        >
          Lädt...
        </span>
      </div>
    );
  }

  if (error || !hkpStatus || !hkpStatus.hasHkp) {
    return null;
  }

  const statusConfig = {
    gruen: {
      color: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
      dotColor: "bg-success-500",
      label: "HKP gültig",
    },
    gelb: {
      color: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
      dotColor: "bg-amber-500",
      label: `HKP läuft ab (${hkpStatus.daysUntilExpiry} Tage)`,
    },
    rot: {
      color: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
      dotColor: "bg-red-500",
      label: "HKP abgelaufen",
    },
  };

  const config = statusConfig[hkpStatus.status];

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full ${config.color} ${
        size === "sm" ? "px-2 py-0.5" : size === "md" ? "px-3 py-1" : "px-4 py-1.5"
      }`}
    >
      <div
        className={`rounded-full ${config.dotColor} ${
          size === "sm" ? "w-2 h-2" : size === "md" ? "w-2.5 h-2.5" : "w-3 h-3"
        }`}
      />
      <span
        className={`font-medium ${
          size === "sm" ? "text-xs" : size === "md" ? "text-sm" : "text-base"
        }`}
      >
        {config.label}
      </span>
    </div>
  );
}

export function useHkpStatus(patientId: string) {
  const [hkpStatus, setHkpStatus] = useState<HkpStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchHkpStatus() {
      try {
        const result = await apiClient.get<HkpStatus>(
          `/api/v1/stammdaten/patients/${patientId}/hkp-status`
        );
        setHkpStatus(result);
      } catch {
        setError("HKP-Status konnte nicht geladen werden.");
      } finally {
        setIsLoading(false);
      }
    }

    if (patientId) {
      fetchHkpStatus();
    }
  }, [patientId]);

  return { hkpStatus, isLoading, error };
}

export function HkpAlertBanner({ patientId }: { patientId: string }) {
  const { hkpStatus, isLoading } = useHkpStatus(patientId);

  if (isLoading || !hkpStatus || !hkpStatus.hasHkp) {
    return null;
  }

  const showAlert =
    hkpStatus.status === "gelb" ||
    hkpStatus.status === "rot" ||
    (hkpStatus.daysUntilExpiry !== undefined && hkpStatus.daysUntilExpiry <= 14);

  if (!showAlert) {
    return null;
  }

  const isExpired = hkpStatus.status === "rot";
  const isExpiring = hkpStatus.status === "gelb";

  return (
    <div
      className={`rounded-lg p-4 ${
        isExpired
          ? "bg-red-50 border border-red-200"
          : isExpiring
            ? "bg-yellow-50 border border-yellow-200"
            : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {isExpired ? (
          <AlertTriangleIcon className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertCircleIcon className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
        )}
        <div>
          <h3 className={`font-semibold ${isExpired ? "text-red-900" : "text-yellow-900"}`}>
            {isExpired
              ? "HKP-Verordnung abgelaufen"
              : `HKP-Verordnung läuft ab in ${hkpStatus.daysUntilExpiry} Tagen`}
          </h3>
          <p className={`text-sm mt-1 ${isExpired ? "text-red-700" : "text-yellow-700"}`}>
            {isExpired
              ? "Bitte erstellen Sie eine neue HKP-Verordnung, um weitere Leistungen zu erbringen."
              : "Bitte prüfen Sie die Gültigkeit der HKP-Verordnung und verlängern Sie diese gegebenenfalls."}
          </p>
        </div>
      </div>
    </div>
  );
}

function AlertTriangleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  );
}

function AlertCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}
