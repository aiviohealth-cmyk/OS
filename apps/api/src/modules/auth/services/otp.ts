import { randomInt, randomUUID } from "node:crypto";
import { sms, eq, and, desc } from "@aivio/db";
import Twilio from "twilio";
import { asTenantId } from "@aivio/db";

// German premium-rate and shared-cost prefixes that must not receive OTP codes
const BLOCKED_DE_PREFIXES = ["+49900", "+49800", "+49700", "+49180", "+49137", "+49138"];

const MAX_VERIFY_ATTEMPTS = 3;
const RESEND_THROTTLE_MS = 60_000; // 60 s
const OTP_TTL_MS = 10 * 60_000; // 10 min

export class OtpService {
  private twilioClient: ReturnType<typeof Twilio> | null;

  constructor(private db: any) {
    // Gracefully degrade in staging when credentials are not yet provisioned
    this.twilioClient =
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
        ? Twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
        : null;
  }

  private isPremiumNumber(phoneNumber: string): boolean {
    return BLOCKED_DE_PREFIXES.some((prefix) => phoneNumber.startsWith(prefix));
  }

  async sendOtp(
    phoneNumber: string,
    tenantId: string
  ): Promise<{ success: boolean; message: string }> {
    if (this.isPremiumNumber(phoneNumber)) {
      return { success: false, message: "Phone number not supported" };
    }

    // 60 s resend throttle — check the most recent OTP for this number
    const [last] = await this.db
      .select()
      .from(sms)
      .where(and(eq(sms.phoneNumber, phoneNumber), eq(sms.tenantId, tenantId)))
      .orderBy(desc(sms.createdAt))
      .limit(1);

    if (last) {
      const elapsed = Date.now() - new Date(last.createdAt).getTime();
      if (elapsed < RESEND_THROTTLE_MS) {
        const secondsLeft = Math.ceil((RESEND_THROTTLE_MS - elapsed) / 1000);
        return {
          success: false,
          message: `Bitte warten Sie ${secondsLeft}s vor einer neuen Code-Anfrage`,
        };
      }
    }

    const code = String(randomInt(100000, 999999));
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    const messageText = `Ihr AIvio-Verifizierungscode: ${code}. Gültig 10 Minuten.`;

    await this.db.insert(sms).values({
      id,
      tenantId,
      phoneNumber,
      message: messageText,
      status: "pending",
      otpCode: code,
      otpExpiresAt: expiresAt,
      attemptCount: 0,
    });

    // Staging mock: log code instead of sending real SMS
    if (!this.twilioClient) {
      console.info(`[OTP-MOCK] ${phoneNumber} → ${code}`);
      await this.db.update(sms).set({ status: "sent" }).where(eq(sms.id, id));
      return { success: true, message: "OTP sent successfully" };
    }

    try {
      await this.twilioClient.messages.create({
        body: messageText,
        from: process.env.TWILIO_FROM_NUMBER as string,
        to: phoneNumber,
      });
      await this.db.update(sms).set({ status: "sent" }).where(eq(sms.id, id));
      return { success: true, message: "OTP sent successfully" };
    } catch (error) {
      console.error("[OTP] Twilio send failed:", error);
      await this.db.update(sms).set({ status: "failed" }).where(eq(sms.id, id));
      return { success: false, message: "Failed to send OTP" };
    }
  }

  async verifyOtp(
    phoneNumber: string,
    otpCode: string,
    tenantId: string
  ): Promise<{ success: boolean; message: string }> {
    const [record] = await this.db
      .select()
      .from(sms)
      .where(and(eq(sms.phoneNumber, phoneNumber), eq(sms.tenantId, tenantId)))
      .orderBy(desc(sms.createdAt))
      .limit(1);

    if (!record) {
      return { success: false, message: "No OTP found for this phone number" };
    }

    if (record.status === "used") {
      return { success: false, message: "OTP has already been used" };
    }

    if (record.status === "failed" || record.attemptCount >= MAX_VERIFY_ATTEMPTS) {
      return {
        success: false,
        message: "Too many failed attempts. Please request a new code.",
      };
    }

    if (new Date() > new Date(record.otpExpiresAt)) {
      return { success: false, message: "OTP has expired" };
    }

    if (record.otpCode !== otpCode) {
      const newCount = record.attemptCount + 1;
      const locked = newCount >= MAX_VERIFY_ATTEMPTS;
      await this.db
        .update(sms)
        .set({
          attemptCount: newCount,
          status: locked ? "failed" : record.status,
        })
        .where(eq(sms.id, record.id));

      return {
        success: false,
        message: locked
          ? "Too many failed attempts. Please request a new code."
          : "Invalid OTP code",
      };
    }

    await this.db.update(sms).set({ status: "used" }).where(eq(sms.id, record.id));
    return { success: true, message: "OTP verified successfully" };
  }
}
