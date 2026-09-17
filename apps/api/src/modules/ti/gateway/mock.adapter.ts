// Mock adapter for KIM PoC testing — simulates successful message delivery
// Use this adapter for development, testing, and PoC demonstrations
// DO NOT use in production — requires real TI-Gateway partner

import type {
  KimInboxMessage,
  KimSendRequest,
  KimSendResult,
  TiGatewayAdapter,
  VzdEintragsResult,
} from "./ti-gateway.interface.js";

export class MockTiGatewayAdapter implements TiGatewayAdapter {
  private messages: KimInboxMessage[] = [];
  private sentMessages: (KimSendRequest & { gatewayMessageId: string })[] = [];

  async kimSend(request: KimSendRequest): Promise<KimSendResult> {
    const gatewayMessageId = `mock-gw-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

    this.sentMessages.push({ ...request, gatewayMessageId });

    return { gatewayMessageId };
  }

  async kimFetchInbox(kimAdresse: string, since?: Date): Promise<KimInboxMessage[]> {
    const filtered = this.messages.filter(
      (msg) => msg.empfaengerKim === kimAdresse && (!since || msg.empfangenAm > since)
    );
    return filtered;
  }

  async vzdLookup(ikNummer: string): Promise<VzdEintragsResult | null> {
    if (ikNummer === "123456789" || ikNummer.startsWith("99")) {
      return {
        kimAdresse: `test-${ikNummer}@kim.test.de`,
        smcbAktiv: true,
        einrichtungsname: "Test-Pflegekasse GmbH",
        ikNummer: ikNummer,
      };
    }
    return null;
  }

  injectInboxMessage(msg: KimInboxMessage) {
    this.messages.push(msg);
  }

  getSentMessages() {
    return this.sentMessages;
  }

  clear() {
    this.messages = [];
    this.sentMessages = [];
  }
}
