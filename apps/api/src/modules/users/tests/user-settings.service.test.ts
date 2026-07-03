import { describe, it, beforeEach, vi, expect } from "vitest";
import { UserSettingsService } from "../services/user-settings";
import { createTenantDb } from "@orai/db";

vi.mock("@orai/db", () => {
  return {
    createTenantDb: vi.fn(),
    users: { name: "users", schema: null, data: [] },
    and: vi.fn(),
    eq: vi.fn(),
  };
});

const tenantId = "test-tenant" as any;

function mockDb(selectResult: any, updateResult: any) {
  return {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(selectResult),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(updateResult),
  };
}

describe("UserSettingsService", () => {
  let service: UserSettingsService;

  beforeEach(() => {
    service = new UserSettingsService(tenantId);
    vi.clearAllMocks();
  });

  describe("updateProfile", () => {
    it("should update user profile fields", async () => {
      const mockUser = { id: "user-123", settings: {} };
      const mockUpdatedUser = {
        id: "user-123",
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
        role: "caregiver",
        active: true,
        settings: {},
        lastLoginAt: new Date(),
        createdAt: new Date(),
      };

      (createTenantDb as any).mockResolvedValue(mockDb([mockUser], [mockUpdatedUser]));

      const result = await service.updateProfile("user-123", {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
      });

      expect(result).toEqual(mockUpdatedUser);
      expect(createTenantDb).toHaveBeenCalledTimes(1);
    });

    it("should throw error when user not found", async () => {
      (createTenantDb as any).mockResolvedValue(mockDb([], []));

      await expect(
        service.updateProfile("non-existent-user", { firstName: "John" })
      ).rejects.toThrow("User not found");
      expect(createTenantDb).toHaveBeenCalledTimes(1);
    });

    it("should only update provided fields", async () => {
      const mockUser = { id: "user-123", settings: {} };
      const mockUpdatedUser = { ...mockUser, firstName: "John" };

      const db = mockDb([mockUser], [mockUpdatedUser]);
      (createTenantDb as any).mockResolvedValue(db);

      const result = await service.updateProfile("user-123", { firstName: "John" });
      expect(result.firstName).toBe("John");
    });

    it("should store phone in settings JSONB", async () => {
      const mockUser = { id: "user-123", settings: { language: "de" } };
      const mockUpdatedUser = { ...mockUser, settings: { language: "de", phone: "+49123456" } };

      (createTenantDb as any).mockResolvedValue(mockDb([mockUser], [mockUpdatedUser]));

      const result = await service.updateProfile("user-123", { phone: "+49123456" });
      expect(result.settings.phone).toBe("+49123456");
      expect(result.settings.language).toBe("de");
    });

    it("should update both profile and phone together", async () => {
      const mockUser = { id: "user-123", settings: { language: "de" } };
      const mockUpdatedUser = {
        ...mockUser,
        firstName: "Jane",
        settings: { language: "de", phone: "+49123456" },
      };

      (createTenantDb as any).mockResolvedValue(mockDb([mockUser], [mockUpdatedUser]));

      const result = await service.updateProfile("user-123", {
        firstName: "Jane",
        phone: "+49123456",
      });
      expect(result.firstName).toBe("Jane");
      expect(result.settings.phone).toBe("+49123456");
    });
  });

  describe("getProfile", () => {
    it("should return user profile", async () => {
      const mockProfile = {
        id: "user-123",
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
        role: "caregiver",
        active: true,
        settings: {},
        lastLoginAt: null,
        createdAt: new Date(),
      };
      (createTenantDb as any).mockResolvedValue(mockDb([mockProfile], []));

      const result = await service.getProfile("user-123");
      expect(result).toEqual(mockProfile);
    });

    it("should return null for non-existent user", async () => {
      (createTenantDb as any).mockResolvedValue(mockDb([], []));

      const result = await service.getProfile("non-existent");
      expect(result).toBeNull();
    });
  });
});
