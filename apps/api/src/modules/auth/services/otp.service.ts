import { eq, and, gt, gte, desc, db, otpCodes } from "@aivio/db";
import { SmsService } from "./sms.service.js";
import { randomInt } from "node:crypto";
import * as bcrypt from "bcrypt";

const CODE_TTL_SECONDS = 600; // 10 minutes
const MAX_SEND_ATTEMPTS = 5;
const MAX_VERIFY_ATTEMPTS = 3;

export class OtpService {
  private smsService = new SmsService();

  generateCode(): string {
    return randomInt(100000, 999999).toString();
  }

  async hashCode(code: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(code, saltRounds);
  }

  async createOtp(phoneNumber: string, tenantId: string): Promise<void> {
    const now = new Date();
    const tenMinutesLater = new Date(now.getTime() + CODE_TTL_SECONDS * 1000);
    const tenMinutesAgo = new Date(now.getTime() - CODE_TTL_SECONDS * 1000);

    // Check recent OTPs to enforce rate limiting
    const recentOtps = await db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.phoneNumber, phoneNumber),
          eq(otpCodes.tenantId, tenantId),
          gte(otpCodes.createdAt, tenMinutesAgo)
        )
      )
      .orderBy(desc(otpCodes.createdAt));

    if (recentOtps.length >= MAX_SEND_ATTEMPTS) {
      throw new Error("Too many OTP requests");
    }

    const code = this.generateCode();
    const hashedCode = await this.hashCode(code);

    await db.insert(otpCodes).values({
      phoneNumber,
      tenantId,
      code: hashedCode,
      expiresAt: tenMinutesLater,
    });

    await this.smsService.sendOtp(phoneNumber, code);
  }

  async verifyOtp(phoneNumber: string, inputCode: string, tenantId: string): Promise<boolean> {
    const now = new Date();

    const otpRecord = await db.query.otpCodes.findFirst({
      where: and(
        eq(otpCodes.phoneNumber, phoneNumber),
        eq(otpCodes.tenantId, tenantId),
        eq(otpCodes.verified, false),
        gt(otpCodes.expiresAt, now)
      ),
      orderBy: [desc(otpCodes.createdAt)],
    });

    if (!otpRecord) {
      return false;
    }

    // Increment attempts
    const newAttempts = otpRecord.attempts + 1;

    if (newAttempts >= MAX_VERIFY_ATTEMPTS) {
      // Invalidate OTP after 3 attempts
      const invalidatePayload = { verified: true, expiresAt: now };
      await db
        .update(otpCodes)
        .set(invalidatePayload as any)
        .where(eq(otpCodes.id, otpRecord.id));
      return false;
    }

    // Update attempts
    const attemptsPayload = { attempts: newAttempts };
    await db
      .update(otpCodes)
      .set(attemptsPayload as any)
      .where(eq(otpCodes.id, otpRecord.id));

    const isValid = await bcrypt.compare(inputCode, otpRecord.code);

    if (isValid) {
      const verifyPayload = { verified: true };
      await db
        .update(otpCodes)
        .set(verifyPayload as any)
        .where(eq(otpCodes.id, otpRecord.id));
    }

    return isValid;
  }
}
