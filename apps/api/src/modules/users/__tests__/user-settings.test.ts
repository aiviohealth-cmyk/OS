import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, users, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { UserSettingsService } from "../services/user-settings.js";

let TENANT_ID: TenantId;
let USER_ID: string;

describe("UserSettingsService", () => {
  let service: UserSettingsService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflege UserSettings",
        slug: "test-usersettings-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Hash: "testpassword123" using the same scrypt format as AuthService
    const { scryptSync, randomBytes } = await import("node:crypto");
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync("testpassword123", salt, 32).toString("hex");
    const passwordHash = `${salt}:${hash}`;

    const [user] = await db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: "settings-test@example.com",
        passwordHash,
        firstName: "Maria",
        lastName: "Muster",
        role: "admin",
      })
      .returning();
    USER_ID = user!.id;

    service = new UserSettingsService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("getProfile", () => {
    it("should return user profile without passwordHash", async () => {
      const profile = await service.getProfile(USER_ID);
      expect(profile).not.toBeNull();
      expect(profile!.id).toBe(USER_ID);
      expect(profile!.email).toBe("settings-test@example.com");
      expect((profile as any).passwordHash).toBeUndefined();
    });

    it("should return null for non-existent user", async () => {
      const result = await service.getProfile("non-existent-id");
      expect(result).toBeNull();
    });
  });

  describe("updateSettings", () => {
    it("should merge settings JSONB", async () => {
      const result = await service.updateSettings(USER_ID, {
        language: "de",
        notifications: { email: true, push: false },
      });

      expect(result).toBeDefined();
      expect((result.settings as any).language).toBe("de");
      expect((result.settings as any).notifications.email).toBe(true);
    });

    it("should merge additional keys without losing existing ones", async () => {
      await service.updateSettings(USER_ID, { language: "en" });
      const result = await service.updateSettings(USER_ID, {
        notifications: { sms: true },
      });

      expect((result.settings as any).language).toBe("en");
      expect((result.settings as any).notifications.sms).toBe(true);
    });
  });

  describe("changePassword", () => {
    it("should change password with correct old password", async () => {
      await expect(
        service.changePassword(USER_ID, "testpassword123", "newpassword456"),
      ).resolves.toBeUndefined();
    });

    it("should throw with incorrect old password", async () => {
      await expect(
        service.changePassword(USER_ID, "wrongpassword", "newpassword456"),
      ).rejects.toThrow("Current password is incorrect");
    });
  });
});
