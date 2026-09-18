"use client";

import * as React from "react";
import { Briefcase } from "lucide-react";
import { ReadonlySectionCard, ProfileField } from "./SectionCard";
import type { ProfileStaff } from "@/lib/api/profile-staff";
import { HANDOFF_PILL_COLORS } from "@/lib/api/qualifikationskatalog";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
}

const EMPLOYMENT_LABELS: Record<string, string> = {
  vollzeit: "Vollzeit",
  teilzeit: "Teilzeit",
  minijob: "Minijob",
  freelance: "Freie Mitarbeit",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Aktiv",
  inactive: "Inaktiv",
  on_leave: "Beurlaubt",
};

const PRIMARY_QUAL_LABELS: Record<string, string> = {
  pflegefachkraft: "Pflegefachkraft",
  pflegehilfskraft: "Pflegehilfskraft",
  pflegeassistent: "Pflegeassistent",
  auszubildende: "Auszubildende",
  honorarkraft: "Honorarkraft",
  sonstige: "Sonstige",
};

const LICENSE_LABELS: Record<string, string> = {
  none: "Keine",
  b: "B",
  be: "BE",
  c1: "C1",
  c1e: "C1E",
};

export function BeschaeftigungSection({ staff, loading }: Props) {
  if (loading && !staff) {
    return (
      <ReadonlySectionCard
        title="Beschäftigung"
        icon={<Briefcase className="w-5 h-5" aria-hidden="true" />}
        hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
      >
        <p className="text-sm text-gray-400">Laden…</p>
      </ReadonlySectionCard>
    );
  }

  return (
    <ReadonlySectionCard
      title="Beschäftigung"
      icon={<Briefcase className="w-5 h-5" aria-hidden="true" />}
      hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
    >
      <div className="grid grid-cols-2 gap-4">
        <ProfileField
          label="Beschäftigungsart"
          value={EMPLOYMENT_LABELS[staff?.employmentType || ""] || staff?.employmentType || "—"}
        />
        <ProfileField
          label="Wochenstunden"
          value={staff?.weeklyHours != null ? `${staff.weeklyHours} h` : "—"}
        />
        <ProfileField
          label="Beschäftigungsbeginn"
          value={staff?.startDate ? new Date(staff.startDate).toLocaleDateString("de-DE") : "—"}
        />
        <ProfileField
          label="Beschäftigungsende"
          value={staff?.endDate ? new Date(staff.endDate).toLocaleDateString("de-DE") : "—"}
        />
        <ProfileField
          label="Status"
          value={STATUS_LABELS[staff?.status || ""] || staff?.status || "—"}
        />
        <ProfileField
          label="Primäre Qualifikation"
          value={
            HANDOFF_PILL_COLORS[staff?.primaryQualification || ""]?.langform ||
            PRIMARY_QUAL_LABELS[staff?.primaryQualification || ""] ||
            staff?.primaryQualification ||
            "—"
          }
        />
        <ProfileField
          label="Führerscheinklasse"
          value={LICENSE_LABELS[staff?.driverLicenseClass || ""] || "—"}
        />
      </div>
    </ReadonlySectionCard>
  );
}
