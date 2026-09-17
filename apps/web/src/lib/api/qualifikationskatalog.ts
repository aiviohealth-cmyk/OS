import { apiClient } from "./client";

export interface QualifikationskatalogItem {
  id: string;
  bundesland: string;
  code: string;
  langform: string;
  pillColorFamily: string | null;
  pillTextColor: string | null;
  pillBgColor: string | null;
  pillBgTint: string | null;
  sortOrder: string | null;
}

export async function getQualifikationskatalog(
  bundesland?: string
): Promise<QualifikationskatalogItem[]> {
  const params = bundesland ? `?bundesland=${encodeURIComponent(bundesland)}` : "";
  const response = await apiClient.get<{ data: QualifikationskatalogItem[] }>(
    `/api/v1/qualifikationskatalog${params}`
  );
  return response.data;
}

export const HANDOFF_PILL_COLORS: Record<
  string,
  { textColor: string; textColorDark: string; bgTint: string; langform: string }
> = {
  PPFK: {
    textColor: "#B83A3A",
    textColorDark: "#7C2727",
    bgTint: "rgba(184,58,58,.13)",
    langform: "Palliativ Pflegefachkraft",
  },
  PFK: {
    textColor: "#3D4FAE",
    textColorDark: "#2A3878",
    bgTint: "rgba(61,79,174,.13)",
    langform: "Pflegefachkraft",
  },
  "PFA LG3": {
    textColor: "#2A8C8C",
    textColorDark: "#1E6363",
    bgTint: "rgba(42,140,140,.13)",
    langform: "Pflegefachassistenz",
  },
  "MFA LG3": {
    textColor: "#2A8C8C",
    textColorDark: "#1E6363",
    bgTint: "rgba(42,140,140,.13)",
    langform: "Medizinische*r Fachangestellte*r",
  },
  "PH LG1": {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegehelfer*in",
  },
  "PH LG2": {
    textColor: "#B83A3A",
    textColorDark: "#7C2727",
    bgTint: "rgba(184,58,58,.13)",
    langform: "Pflegehelfer*in",
  },
  PA: {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegeassistenz",
  },
  PK: {
    textColor: "#4A5468",
    textColorDark: "#2F3644",
    bgTint: "rgba(74,84,104,.13)",
    langform: "Pflegekraft",
  },
  HWK: {
    textColor: "#B87A1A",
    textColorDark: "#7A4F0E",
    bgTint: "rgba(184,122,26,.13)",
    langform: "Hauswirtschaftskraft",
  },
  BK: {
    textColor: "#A0357A",
    textColorDark: "#6E2554",
    bgTint: "rgba(160,53,122,.13)",
    langform: "Betreuungskraft",
  },
  AUS: {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "in Ausbildung",
  },
  "FSJ-BJD": {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "FSJ/BJD",
  },
  "FSJ/BJD": {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "FSJ/BJD",
  },
  KEINE: {
    textColor: "#6B7280",
    textColorDark: "#374151",
    bgTint: "rgba(107,114,128,.13)",
    langform: "Keine Angabe",
  },
};
