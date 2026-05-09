import { eq, and, lt, desc } from 'drizzle-orm';
import { db } from '../../db';
import { otpCodes } from '../../../db/src/schema/otp_codes';
import { SmsService } from './sms.service';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcrypt';
import { timingSafeEqual } from 'crypto';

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
    
    // Check recent OTPs to enforce rate limiting
    const recentOtps = await db.select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.phoneNumber, phoneNumber),
          eq(otpCodes.tenantId, tenantId),
          lt(otpCodes.createdAt, tenMinutesLater)
        )
      )
      .orderBy(desc(otpCodes.createdAt));
    
    if (recentOtps.length >= MAX_SEND_ATTEMPTS) {
      throw new Error('Too many OTP requests');
    }
    
    const code = this.generateCode();
    const hashedCode = await this.hashCode(code);
    
    await db.insert(otpCodes).values({
      phoneNumber,
      tenantId,
      code: hashedCode,
      expiresAt: tenMinutesLater,
      attempts: 0,
      verified: false,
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
        lt(otpCodes.expiresAt, now)
      ),
      orderBy: [desc(otpCodes.createdAt)]
    });
    
    if (!otpRecord) {
      return false;
    }
    
    // Increment attempts
    const newAttempts = otpRecord.attempts + 1;
    
    if (newAttempts >= MAX_VERIFY_ATTEMPTS) {
      // Invalidate OTP after 3 attempts
      await db.update(otpCodes)
        .set({ verified: true, expiresAt: now })
        .where(eq(otpCodes.id, otpRecord.id));
      return false;
    }
    
    // Update attempts
    await db.update(otpCodes)
      .set({ attempts: newAttempts })
      .where(eq(otpCodes.id, otpRecord.id));
    
    // Timing-safe comparison
    const inputBuffer = Buffer.from(inputCode);
    const hashBuffer = Buffer.from(otpRecord.code);
    
    const isValid = await bcrypt.compare(inputCode, otpRecord.code);
    
    if (isValid) {
      await db.update(otpCodes)
        .set({ verified: true })
        .where(eq(otpCodes.id, otpRecord.id));
    }
    
    return isValid;
  }
}