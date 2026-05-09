import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, users, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { AuthService } from "../services/auth.js";
import { scryptSync, randomBytes } from "node:crypto";

let TENANT_ID: TenantId;
let TEST_USER_ID: string;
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
      .values({ name: "Auth Test Tenant", slug: "auth-test-tenant-ci", bundesland: "NRW" })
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
    TEST_USER_ID = user!.id;

    service = new AuthService(db);
  });

  afterAll(async () => {
<<<<<<< HEAD
=======
    // Cascade delete via tenant
>>>>>>> develop
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

<<<<<<< HEAD
  describe("login (email)", () => {
    it("should login successfully with valid email credentials", async () => {
=======
  describe("login", () => {
    it("should login successfully with valid credentials", async () => {
>>>>>>> develop
      const result = await service.login({ email: TEST_EMAIL, password: TEST_PASSWORD });

      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.user.tenantId).toBe(TENANT_ID);
      expect(result.refreshToken).toBeDefined();
    });

    it("should fail with invalid email", async () => {
      await expect(
        service.login({ email: "invalid@example.com", password: TEST_PASSWORD })
      ).rejects.toThrow("Invalid credentials");
    });

    it("should fail with invalid password", async () => {
      await expect(service.login({ email: TEST_EMAIL, password: "wrongpassword" })).rejects.toThrow(
        "Invalid credentials"
      );
    });

    it("should fail with inactive user", async () => {
<<<<<<< HEAD
=======
      // Create inactive user
>>>>>>> develop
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

<<<<<<< HEAD
=======
      // Cleanup
>>>>>>> develop
      await db.delete(users).where(eq(users.id, inactiveUser!.id));
    });
  });

<<<<<<< HEAD
  describe("login (composite ID)", () => {
    it("should login successfully with valid composite ID", async () => {
      // Fetch the tenant_number and employee_number assigned by the DB
      const [tenant] = await db
        .select({ tenantNumber: tenants.tenantNumber })
        .from(tenants)
        .where(eq(tenants.id, TENANT_ID))
        .limit(1);
      const [user] = await db
        .select({ employeeNumber: users.employeeNumber })
        .from(users)
        .where(eq(users.id, TEST_USER_ID))
        .limit(1);

      const compositeId = `${tenant!.tenantNumber}:${user!.employeeNumber}`;
      const result = await service.login({ compositeId, password: TEST_PASSWORD });

      expect(result).toBeDefined();
      expect(result.user.tenantId).toBe(TENANT_ID);
      expect(result.refreshToken).toBeDefined();
    });

    it("should fail with non-existent composite ID", async () => {
      await expect(
        service.login({ compositeId: "99999:99999", password: TEST_PASSWORD })
      ).rejects.toThrow("Invalid credentials");
    });
  });

  describe("refresh", () => {
    it("should generate new access token with valid refresh token", async () => {
      const { refreshToken } = await service.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
      const result = await service.refresh(refreshToken);

      expect(result).toBeDefined();
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.refreshToken).toBeDefined();
      expect(result.refreshToken).not.toBe(refreshToken);
=======
  describe("refresh", () => {
    it("should generate new access token with valid refresh token", async () => {
      // First login
      const { refreshToken } = await service.login({ email: TEST_EMAIL, password: TEST_PASSWORD });

      // Then refresh
      const result = await service.refresh(refreshToken);

      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.refreshToken).toBeDefined();
      expect(result.refreshToken).not.toBe(refreshToken); // Should be a new token
>>>>>>> develop
    });

    it("should fail with invalid refresh token", async () => {
      await expect(service.refresh("invalid-token")).rejects.toThrow("Invalid refresh token");
    });
  });

  describe("logout", () => {
    it("should invalidate refresh token", async () => {
<<<<<<< HEAD
      const { refreshToken } = await service.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
      await service.logout(refreshToken);
=======
      // Login
      const { refreshToken } = await service.login({ email: TEST_EMAIL, password: TEST_PASSWORD });

      // Logout
      await service.logout(refreshToken);

      // Try to use the same refresh token
>>>>>>> develop
      await expect(service.refresh(refreshToken)).rejects.toThrow("Invalid refresh token");
    });
  });
});
