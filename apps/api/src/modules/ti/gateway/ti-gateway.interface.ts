// TI-Gateway adapter interface — plugged by partner-specific implementation once
// GRAAAAAA-693 (partner selection) is resolved.

export interface KimSendRequest {
  absenderKim: string;
  empfaengerKim: string;
  betreff: string;
  nachrichtBody: string;
  dienstkennung?: string;
  anhaenge?: Array<{
    dateiname: string;
    mimeType: string;
    inhaltBase64: string;
  }>;
}

export interface KimSendResult {
  gatewayMessageId: string;
}

export interface KimInboxMessage {
  gatewayMessageId: string;
  absenderKim: string;
  empfaengerKim: string;
  betreff: string;
  nachrichtBody: string;
  empfangenAm: Date;
  dienstkennung?: string;
  anhaenge: Array<{
    dateiname: string;
    mimeType: string;
    groesseBytes: number;
  }>;
}

export interface VzdEintragsResult {
  kimAdresse?: string;
  smcbAktiv: boolean;
  einrichtungsname?: string;
  ikNummer?: string;
}

export interface TiGatewayAdapter {
  /**
   * Send a KIM message. Throws if gateway is unavailable or misconfigured.
   */
  kimSend(request: KimSendRequest): Promise<KimSendResult>;

  /**
   * Fetch new messages from the KIM inbox. Returns messages newer than `since` if provided.
   */
  kimFetchInbox(kimAdresse: string, since?: Date): Promise<KimInboxMessage[]>;

  /**
   * Query the gematik VZD (Verzeichnisdienst) for a facility by IK number.
   * Returns null if not found.
   */
  vzdLookup(ikNummer: string): Promise<VzdEintragsResult | null>;
}
