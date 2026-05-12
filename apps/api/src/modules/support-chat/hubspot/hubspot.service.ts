import pino from "pino";

export interface HubSpotTicket {
  id: string;
  createdAt: string;
}

export class HubspotService {
  private readonly logger = pino({ name: "HubspotService" });
  private readonly apiUrl = "https://api.hubapi.com/crm/v3/objects/tickets";

  async createTicket(subject: string, body: string, contactEmail?: string): Promise<HubSpotTicket> {
    const token = process.env.HUBSPOT_PRIVATE_TOKEN;
    if (!token) {
      throw new Error("HUBSPOT_PRIVATE_TOKEN not configured");
    }

    const properties = {
      subject,
      content: body,
      ...(contactEmail && { hs_pipeline: "0", hs_pipeline_stage: "1" }),
    };

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ properties }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const data = await response.json();

      return {
        id: data.id,
        createdAt: data.createdAt,
      };
    } catch (error) {
      this.logger.error({ error }, "Failed to create HubSpot ticket");
      throw error;
    }
  }
}
