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

// Re-export canonical constants, types and display mappings generated from SSoT (GRAAAAAA-15279)
export {
  CATALOG_QUALIFICATION_CODES,
  type CatalogQualificationCode,
  type PillColorConfig,
  HANDOFF_PILL_COLORS,
  SHORT_DISPLAY,
  pillDisplayCode,
  LEGACY_TO_CATALOG_CODE,
} from "./generated-qualifikationskatalog";
