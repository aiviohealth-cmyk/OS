import { apiClient } from "./client";

export interface SepaMandate {
  iban: string;
  accountHolder: string;
  bankName: string;
}

export interface DemoExitRequest {
  sepa: SepaMandate;
  planId?: string;
}

export interface DemoExitResponse {
  productionTenantId: string;
  onboardingToken: string;
  redirectTo: string;
}

class DemoClient {
  async exitDemo(data: DemoExitRequest): Promise<DemoExitResponse> {
    return apiClient.post<DemoExitResponse>("/api/demo/exit", data);
  }

  async validateIban(
    iban: string,
  ): Promise<{ valid: boolean; bankName?: string }> {
    return apiClient.post<{ valid: boolean; bankName?: string }>(
      "/api/demo/validate-iban",
      {
        iban,
      },
    );
  }
}

export const demoClient = new DemoClient();

export function formatIban(raw: string): string {
  const cleaned = raw.replace(/\s+/g, "").toUpperCase();
  return cleaned.replace(/(.{4})/g, "$1 ").trim();
}

export function isValidIbanFormat(iban: string): boolean {
  const cleaned = iban.replace(/\s+/g, "");
  return /^[A-Z]{2}\d{2}[A-Z0-9]{1,30}$/.test(cleaned);
}
