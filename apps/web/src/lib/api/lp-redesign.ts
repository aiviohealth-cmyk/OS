import { apiClient } from "./client";
import type { AiFinding } from "./lp-redesign.types";

export async function fetchAiOptimize(
  patientId: string,
  versionId: string
): Promise<{ findings: AiFinding[] }> {
  return apiClient.post<{ findings: AiFinding[] }>(
    `/v1/patients/${patientId}/leistungsplanung/versions/${versionId}/ai-optimize`,
    {}
  );
}
