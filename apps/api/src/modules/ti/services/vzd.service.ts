import type { TiGatewayAdapter } from "../gateway/ti-gateway.interface.js";

export class VzdService {
  constructor(private readonly gateway: TiGatewayAdapter) {}

  async lookup(ikNummer: string) {
    return this.gateway.vzdLookup(ikNummer);
  }
}
