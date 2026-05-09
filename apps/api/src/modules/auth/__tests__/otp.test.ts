import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { OtpService } from "../services/otp.service";
import { db, otpCodes, tenants, eq } from "@aivio/db";

vi.mock("twilio", () => {
  return {
    default: vi.fn(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({ sid: "SM123" }),
      },
    })),
  };
});

const tenantId = "tenant-otp-test-123";
const phoneNumber = "+4915112345678";

describe("OtpService", () => {
  let otpService: OtpService;

  beforeAll(async () => {
    await db.insert(tenants).values({
      id: tenantId,
      name: "OTP Test Tenant",
      slug: "otp-test-tenant-123",
      bundesland: "NRW",
    });
  });

  afterAll(async () => {
    await db.delete(tenants).where(eq(tenants.id, tenantId));
  });

  beforeEach(() => {
    vi.clearAllMocks();
    otpService = new OtpService();
  });

  describe("generateCode", () => {
    it("should generate a 6-digit numeric code", () => {
      const code = otpService.generateCode();
      expect(code).toMatch(/^\d{6}$/);
    });
  });

  describe("hashCode", () => {
    it("should hash the code using bcrypt", async () => {
      const code = "123456";
      const hashed = await otpService.hashCode(code);
      expect(hashed).not.toBe(code);
      // Verify hash is valid
      const isValid = await import("bcrypt").then((bcrypt) => bcrypt.compare(code, hashed));
      expect(isValid).toBe(true);
    });
  });

  describe("createOtp", () => {
    it("should create a new OTP and send SMS", async () => {
      const sendOtpSpy = vi
        .spyOn((otpService as any).smsService, "sendOtp")
        .mockResolvedValue(undefined);

      await otpService.createOtp(phoneNumber, tenantId);

      const [otp] = await db.select().from(otpCodes).where(eq(otpCodes.phoneNumber, phoneNumber));
      expect(otp).toBeDefined();
      expect(otp?.verified).toBe(false);
      expect(otp?.attempts).toBe(0);

      const expiresAt = otp?.expiresAt as Date;
      const diff = expiresAt.getTime() - Date.now();
      expect(diff).toBeGreaterThan(590000); // at least 9m50s remaining
      expect(diff).toBeLessThan(610000); // at most 10m10s remaining

      expect(sendOtpSpy).toHaveBeenCalledWith(phoneNumber, expect.stringMatching(/^\d{6}$/));
    });

    it("should enforce rate limiting (max 5 sends per 10 minutes)", async () => {
      // Create 5 recent OTPs
      for (let i = 0; i < 5; i++) {
        await db.insert(otpCodes).values({
          phoneNumber,
          tenantId,
          code: "hashed",
          expiresAt: new Date(Date.now() + 600000),
          attempts: 0,
          verified: false,
        });
      }

      await expect(otpService.createOtp(phoneNumber, tenantId)).rejects.toThrow(
        "Too many OTP requests"
      );
    });
  });

  describe("verifyOtp", () => {
    let validCode: string;
    let validHash: string;

    beforeEach(async () => {
      // Clean up leftover OTP rows from previous tests
      await db.delete(otpCodes).where(eq(otpCodes.phoneNumber, phoneNumber));

      validCode = "123456";
      validHash = await otpService.hashCode(validCode);

      await db.insert(otpCodes).values({
        phoneNumber,
        tenantId,
        code: validHash,
        expiresAt: new Date(Date.now() + 600000),
        attempts: 0,
        verified: false,
      });
    });

    it("should verify a correct OTP", async () => {
      const isValid = await otpService.verifyOtp(phoneNumber, validCode, tenantId);
      expect(isValid).toBe(true);

      const [otp] = await db.select().from(otpCodes).where(eq(otpCodes.phoneNumber, phoneNumber));
      expect(otp?.verified).toBe(true);
      expect(otp?.attempts).toBe(1);
    });

    it("should reject an incorrect OTP", async () => {
      const isValid = await otpService.verifyOtp(phoneNumber, "654321", tenantId);
      expect(isValid).toBe(false);

      const [otp] = await db.select().from(otpCodes).where(eq(otpCodes.phoneNumber, phoneNumber));
      expect(otp?.verified).toBe(false);
      expect(otp?.attempts).toBe(1);
    });

    it("should invalidate OTP after 3 failed attempts", async () => {
      // First two failed attempts
      await otpService.verifyOtp(phoneNumber, "000000", tenantId);
      await otpService.verifyOtp(phoneNumber, "000000", tenantId);

      // Third failed attempt should invalidate
      await otpService.verifyOtp(phoneNumber, "000000", tenantId);

      const [otp] = await db.select().from(otpCodes).where(eq(otpCodes.phoneNumber, phoneNumber));
      expect(otp?.verified).toBe(true); // Marked as verified to prevent reuse
      expect((otp?.expiresAt as Date).getTime()).toBeLessThan(Date.now()); // Expired
    });

    it("should reject expired OTP", async () => {
      // Create expired OTP
      const expiredHash = await otpService.hashCode("111111");
      await db.insert(otpCodes).values({
        phoneNumber: "+4915199999999",
        tenantId,
        code: expiredHash,
        expiresAt: new Date(Date.now() - 1000),
        attempts: 0,
        verified: false,
      });

      const isValid = await otpService.verifyOtp("+4915199999999", "111111", tenantId);
      expect(isValid).toBe(false);
    });
  });
});
