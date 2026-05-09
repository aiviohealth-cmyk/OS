import Twilio from "twilio";
import { logger } from "../../utils/logger";

export class SmsService {
  private client: Twilio.Twilio | null = null;

  constructor() {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.client = Twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN,
      );
    } else {
      logger.warn(
        "Twilio credentials not set. SMS sending is disabled (sandbox mode).",
      );
    }
  }

  async sendOtp(to: string, code: string): Promise<void> {
    if (!this.client) {
      logger.info({ to, code }, "SMS OTP (sandbox mode — no credentials)");
      return;
    }

    try {
      await this.client.messages.create({
        body: `Ihr AIvio-Code: ${code}. Gültig für 10 Minuten.`,
        from: process.env.TWILIO_FROM_NUMBER as string,
        to,
      });
    } catch (error) {
      logger.error({ error, to }, "Failed to send OTP SMS");
      throw error;
    }
  }
}
