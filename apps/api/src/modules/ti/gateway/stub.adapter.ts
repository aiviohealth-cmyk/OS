// Stub adapter — active until a real TI-Gateway partner is configured (GRAAAAAA-693).
// All KIM send/receive operations return a 503-style error so callers get a clear
// "not yet configured" signal rather than a silent no-op.

import type {
  TiGatewayAdapter,
  KimSendRequest,
  KimSendResult,
  KimInboxMessage,
  VzdEintragsResult,
} from "./ti-gateway.interface.js";

export class StubTiGatewayAdapter implements TiGatewayAdapter {
  async kimSend(_request: KimSendRequest): Promise<KimSendResult> {
    throw new TiGatewayNotConfiguredError(
      "KIM-Versand noch nicht verfügbar — TI-Gateway-Partner noch nicht konfiguriert.",
    );
  }

  async kimFetchInbox(
    _kimAdresse: string,
    _since?: Date,
  ): Promise<KimInboxMessage[]> {
    throw new TiGatewayNotConfiguredError(
      "KIM-Posteingang noch nicht verfügbar — TI-Gateway-Partner noch nicht konfiguriert.",
    );
  }

  async vzdLookup(_ikNummer: string): Promise<VzdEintragsResult | null> {
    // VZD lookup returns a safe stub response so onboarding flow works in dev/staging
    // without a real gematik accreditation.
    return null;
  }
}

export class TiGatewayNotConfiguredError extends Error {
  readonly code = "TI_GATEWAY_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "TiGatewayNotConfiguredError";
  }
}
