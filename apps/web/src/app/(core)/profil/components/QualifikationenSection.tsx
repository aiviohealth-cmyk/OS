"use client";

import * as React from "react";
import { GraduationCap, AlertTriangle } from "lucide-react";
import { ReadonlySectionCard } from "./SectionCard";
import type { ProfileQualification } from "@/lib/api/profile-staff";

interface Props {
  qualifications: ProfileQualification[] | null;
  loading: boolean;
  staffId: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  exam: "Examen",
  certificate: "Zertifikat",
  training: "Fortbildung",
  license: "Lizenz",
  other: "Sonstiges",
};

export function QualifikationenSection({ qualifications, loading, staffId }: Props) {
  if (loading && !qualifications) {
    return (
      <ReadonlySectionCard
        title="Qualifikationen & Nachweise"
        icon={<GraduationCap className="w-5 h-5" aria-hidden="true" />}
        hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
      >
        <p className="text-sm text-gray-400">Laden…</p>
      </ReadonlySectionCard>
    );
  }

  const qData = qualifications || [];

  return (
    <ReadonlySectionCard
      title="Qualifikationen & Nachweise"
      icon={<GraduationCap className="w-5 h-5" aria-hidden="true" />}
      hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
    >
      {qData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <GraduationCap className="w-10 h-10 text-gray-300 mb-3" aria-hidden="true" />
          <p className="text-sm text-gray-500">Keine Qualifikationsnachweise hinterlegt</p>
        </div>
      ) : (
        <div className="space-y-3">
          {qData.map((qual) => {
            const expiryDate = qual.expiryDate ? new Date(qual.expiryDate) : null;
            const daysUntilExpiry = expiryDate
              ? Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;
            const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry < 30;

            return (
              <div
                key={qual.id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[var(--brand-ink)] font-medium truncate">
                      {qual.name}
                    </span>
                    {isExpiringSoon && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-red-50 text-red-700 rounded-full flex-shrink-0">
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        {daysUntilExpiry! <= 0 ? "Abgelaufen" : `${daysUntilExpiry} Tage`}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {CATEGORY_LABELS[qual.category] || qual.category}
                  </span>
                </div>
                <div className="text-xs text-gray-400 flex-shrink-0 ml-4">
                  {expiryDate ? (
                    <span className={isExpiringSoon ? "text-red-600 font-medium" : ""}>
                      Gültig bis{" "}
                      {expiryDate.toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </span>
                  ) : (
                    <span>Unbefristet</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ReadonlySectionCard>
  );
}
