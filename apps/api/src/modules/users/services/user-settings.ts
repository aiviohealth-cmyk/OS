import { scryptSync, randomBytes } from "node:crypto";
import { type TenantId, createTenantDb, users } from "@aivio/db";
import { eq, and } from "@aivio/db";

export class UserSettingsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async getProfile(userId: string) {
    const db = await createTenantDb(this.tenantId);
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        active: users.active,
        settings: users.settings,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.tenantId, this.tenantId)))
      .limit(1);
    return user ?? null;
  }

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ) {
    const db = await createTenantDb(this.tenantId);

    const [user] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.tenantId, this.tenantId)))
      .limit(1);

    if (!user) throw new Error("User not found");

    if (!this.verifyPassword(oldPassword, user.passwordHash)) {
      throw new Error("Current password is incorrect");
    }

    const newHash = this.hashPassword(newPassword);
    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: new Date() } as any)
      .where(and(eq(users.id, userId), eq(users.tenantId, this.tenantId)));
  }

  async updateSettings(
    userId: string,
    patch: {
      language?: string;
      notifications?: { email?: boolean; push?: boolean; sms?: boolean };
      [key: string]: unknown;
    },
  ) {
    const db = await createTenantDb(this.tenantId);

    const [user] = await db
      .select({ settings: users.settings })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.tenantId, this.tenantId)))
      .limit(1);

    if (!user) throw new Error("User not found");

    const merged = { ...(user.settings ?? {}), ...patch };

    const [updated] = await db
      .update(users)
      .set({ settings: merged, updatedAt: new Date() } as any)
      .where(and(eq(users.id, userId), eq(users.tenantId, this.tenantId)))
      .returning({
        id: users.id,
        settings: users.settings,
      });

    return updated!;
  }

  private hashPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 32).toString("hex");
    return `${salt}:${hash}`;
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split(":");
    const salt = parts[0]!;
    const stored = parts[1]!;
    const computed = scryptSync(password, salt, 32).toString("hex");
    return computed === stored;
  }
}
