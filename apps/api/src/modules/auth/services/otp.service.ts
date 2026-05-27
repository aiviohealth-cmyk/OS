import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { and, desc, eq, sql } from "@aivio/db";
import { otp_codes } from "@aivio/db";

interface Db {
  select: any;
  insert: any;
  update: any;
  delete: any;
}

export class OtpService {
  constructor(private db: Db) {}

  generateCode(): string {
    return randomInt(100000, 999999).toString();
  }

  hashCode(code: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(code, salt, 32, {
      N: 16384,
      r: 1,
      p: 1,
      maxmem: 67108864,
    }).toString("hex");
    return `${salt}:${hash}`;
  }

  async createOtp(
    phoneNumber: string,
    tenantId: string
  ): Promise<{ success: boolean; expiresIn: number }> {
    // Check for active OTP
    const existing = await this.db
      .select()
      .from(otp_codes)
      .where(
        and(
          eq(otp_codes.phoneNumber, phoneNumber),
          eq(otp_codes.tenantId, tenantId),
          eq(otp_codes.verified, false),
          sql`expires_at > NOW()`
        )
      )
      .limit(1);

    if (existing && existing.length > 0) {
      const expiresIn = Math.floor((new Date(existing[0].expiresAt).getTime() - Date.now()) / 1000);
      return { success: true, expiresIn: Math.max(0, expiresIn) };
    }

    // Rate limit: max 5 sends per 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentSends = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(otp_codes)
      .where(
        and(
          eq(otp_codes.phoneNumber, phoneNumber),
          eq(otp_codes.tenantId, tenantId),
          sql`created_at > ${tenMinutesAgo}`
        )
      );

    if (recentSends && recentSends[0]?.count >= 5) {
      throw new Error("Too many OTP requests");
    }

    const code = this.generateCode();
    const codeHash = this.hashCode(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.db.insert(otp_codes).values({
      phoneNumber,
      tenantId,
      codeHash,
      expiresAt,
      attempts: 0,
      verified: false,
    });

    // TODO: Send SMS via Twilio when credentials available
    // const client = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    // await client.messages.create({
    //   body: `Ihr Aivio-Verifizierungscode: ${code}`,
    //   to: phoneNumber,
    //   from: process.env.TWILIO_FROM_NUMBER,
    // });

    return { success: true, expiresIn: 600 };
  }

  async verifyOtp(
    phoneNumber: string,
    code: string,
    tenantId: string
  ): Promise<{ success: boolean; verified: boolean }> {
    // Get latest unverified, non-expired OTP
    const otps = await this.db
      .select()
      .from(otp_codes)
      .where(
        and(
          eq(otp_codes.phoneNumber, phoneNumber),
          eq(otp_codes.tenantId, tenantId),
          eq(otp_codes.verified, false),
          sql`expires_at > NOW()`
        )
      )
      .orderBy(desc(otp_codes.createdAt))
      .limit(1);

    if (!otps || otps.length === 0) {
      return { success: false, verified: false };
    }

    const otp = otps[0];

    // Increment attempts
    const newAttempts = otp.attempts + 1;
    if (newAttempts >= 3) {
      // Invalidate OTP after 3 attempts
      await this.db
        .update(otp_codes)
        .set({ verified: true, expiresAt: new Date() })
        .where(eq(otp_codes.id, otp.id));
      return { success: false, verified: false };
    }

    // Update attempts
    await this.db.update(otp_codes).set({ attempts: newAttempts }).where(eq(otp_codes.id, otp.id));

    // Timing-safe comparison
    const [salt, storedHash] = otp.codeHash.split(":");
    const computed = scryptSync(code, salt, 32, {
      N: 16384,
      r: 1,
      p: 1,
      maxmem: 67108864,
    }).toString("hex");
    const isValid = timingSafeEqual(Buffer.from(computed, "hex"), Buffer.from(storedHash, "hex"));

    if (!isValid) {
      return { success: false, verified: false };
    }

    // Mark as verified
    await this.db.update(otp_codes).set({ verified: true }).where(eq(otp_codes.id, otp.id));

    return { success: true, verified: true };
  }
}
