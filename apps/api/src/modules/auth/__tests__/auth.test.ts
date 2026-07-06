import { randomBytes, scryptSync } from "node:crypto";
import { asTenantId, db, eq, tenants, users } from "@orai/db";
import type { TenantId } from "@orai/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "../services/auth.js";

let TENANT_ID: TenantId;
let _TEST_USER_ID: string;
const TEST_PASSWORD = "Test@1234";
const TEST_EMAIL = "test-auth@example.com";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

describe("AuthService", () => {
  let service: AuthService;

  beforeAll(async () => {
    // Insert test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Auth Test Tenant",
        slug: "auth-test-tenant-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Insert test user
    const [user] = await db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: TEST_EMAIL,
        passwordHash: hashPassword(TEST_PASSWORD),
        firstName: "Test",
        lastName: "User",
        role: "admin",
        active: true,
      })
      .returning();
    _TEST_USER_ID = user!.id;

    service = new AuthService(db);
  });

  afterAll(async () => {
    // Cascade delete via tenant
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("login", () => {
    it("should login successfully with valid credentials", async () => {
      const result = await service.login({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });

      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.user.tenantId).toBe(TENANT_ID);
      expect(result.refreshToken).toBeDefined();
    });

    it("should fail with invalid email", async () => {
      await expect(
        service.login({
          email: "invalid@example.com",
          password: TEST_PASSWORD,
        })
      ).rejects.toThrow("Invalid credentials");
    });

    it("should fail with invalid password", async () => {
      await expect(service.login({ email: TEST_EMAIL, password: "wrongpassword" })).rejects.toThrow(
        "Invalid credentials"
      );
    });

    it("should fail with inactive user", async () => {
      // Create inactive user
      const [inactiveUser] = await db
        .insert(users)
        .values({
          tenantId: TENANT_ID,
          email: "inactive@example.com",
          passwordHash: hashPassword("Test@1234"),
          firstName: "Inactive",
          lastName: "User",
          role: "caregiver",
          active: false,
        })
        .returning();

      await expect(
        service.login({ email: "inactive@example.com", password: "Test@1234" })
      ).rejects.toThrow("User account is inactive");

      // Cleanup
      await db.delete(users).where(eq(users.id, inactiveUser!.id));
    });
  });

  describe("refresh", () => {
    it("should generate new access token with valid refresh token", async () => {
      // First login
      const { refreshToken } = await service.login({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });

      // Then refresh
      const result = await service.refresh(refreshToken);

      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.refreshToken).toBeDefined();
      expect(result.refreshToken).not.toBe(refreshToken); // Should be a new token
    });

    it("should fail with invalid refresh token", async () => {
      await expect(service.refresh("invalid-token")).rejects.toThrow("Invalid refresh token");
    });
  });

  describe("logout", () => {
    it("should invalidate refresh token", async () => {
      // Login
      const { refreshToken } = await service.login({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });

      // Logout
      await service.logout(refreshToken);

      // Try to use the same refresh token
      await expect(service.refresh(refreshToken)).rejects.toThrow("Invalid refresh token");
    });
  });

  describe("forgotPassword", () => {
    it("should generate reset token for valid email", async () => {
      const result = await service.forgotPassword(TEST_EMAIL);

      expect(result).toBeDefined();
      expect(result.resetToken).toBeDefined();
      expect(result.userId).toBeDefined();
      expect(result.email).toBe(TEST_EMAIL);
    });

    it("should fail with non-existent email", async () => {
      await expect(service.forgotPassword("nonexistent@example.com")).rejects.toThrow(
        "Email not found"
      );
    });
  });

  describe("resetPassword", () => {
    it("should reset password with valid token", async () => {
      const newPassword = "NewPassword@1234";

      // First request a reset token
      const { resetToken } = await service.forgotPassword(TEST_EMAIL);

      // Then use it to reset the password
      const result = await service.resetPassword(resetToken, newPassword);

      expect(result).toBeDefined();
      expect(result.userId).toBeDefined();
      expect(result.email).toBe(TEST_EMAIL);

      // Verify we can login with the new password
      const loginResult = await service.login({
        email: TEST_EMAIL,
        password: newPassword,
      });
      expect(loginResult.user.email).toBe(TEST_EMAIL);
    });

    it("should fail with invalid token", async () => {
      await expect(service.resetPassword("invalid-token", "NewPassword@1234")).rejects.toThrow(
        "Invalid or expired reset token"
      );
    });

    it("should fail with expired token", async () => {
      // Generate a token
      const { resetToken } = await service.forgotPassword(TEST_EMAIL);

      // Manually expire the token by updating the database
      const user = await db.select().from(users).where(eq(users.email, TEST_EMAIL)).limit(1);

      if (user[0]) {
        await db
          .update(users)
          .set({ resetTokenExpiry: new Date(0) }) // Set to past
          .where(eq(users.id, user[0].id));

        await expect(service.resetPassword(resetToken, "NewPassword@1234")).rejects.toThrow(
          "Reset token expired"
        );
      }
    });
  });
});
