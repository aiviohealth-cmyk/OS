import { apiClient } from "@/lib/api/client";

export interface KimAnhang {
  dateiname: string;
  mimeType: string;
  groesseBytes: number;
  s3Key: string;
}

export interface KimNachricht {
  id: string;
  richtung: "inbound" | "outbound";
  status: "pending" | "sent" | "failed";
  absenderKim: string;
  empfaengerKim: string;
  betreff: string;
  nachrichtBody: string;
  dienstkennung: string | null;
  anhaenge: KimAnhang[] | null;
  gatewayMessageId: string | null;
  empfangenAm: string | null;
  gesendetAm: string | null;
  sendeVersucheAnzahl: number;
  gatewayFehlerCode: string | null;
  gatewayFehlerText: string | null;
}

export interface KimInboxResponse {
  data: KimNachricht[];
  total: number;
}

export interface KimSyncResponse {
  data: { synced: number };
}

export interface KimSendInput {
  empfaengerKim: string;
  betreff: string;
  nachrichtBody: string;
  dienstkennung?: string;
  anhaenge?: {
    dateiname: string;
    mimeType: string;
    inhaltBase64: string;
  }[];
}

export interface KimSendResponse {
  id: string;
  status: string;
}

export interface ElnwSubmitResponse {
  status: string;
  bundleId: string;
}

export async function getKimInbox(params?: {
  dienstkennung?: string;
  page?: number;
  limit?: number;
}): Promise<KimInboxResponse> {
  const query = new URLSearchParams();
  if (params?.dienstkennung) query.set("dienstkennung", params.dienstkennung);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  return apiClient.get<KimInboxResponse>(`/api/v1/ti/kim/inbox?${query.toString()}`);
}

export async function syncKimInbox(): Promise<KimSyncResponse> {
  return apiClient.post<KimSyncResponse>("/api/v1/ti/kim/inbox/sync", {});
}

export async function sendKimNachricht(data: KimSendInput): Promise<KimSendResponse> {
  return apiClient.post<KimSendResponse>("/api/v1/ti/kim/send", data);
}

export async function submitElnwBundle(periodId: string): Promise<ElnwSubmitResponse> {
  return apiClient.post<ElnwSubmitResponse>(`/v1/billing/periods/${periodId}/submit-elnw`, {});
}
