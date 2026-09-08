import { randomBytes } from "node:crypto";
import { auth_identities, pending_registrations, tenant_modules, users } from "@orai/db";
import { eq, and, lt } from "drizzle-orm";
import type { User } from "@orai/db";

export type Provider = "google" | "microsoft" | "apple" | "email";

export interface ProviderProfile {
  provider: Provider;
  providerSubject: string;
  email: string;
  firstName?: string;
  lastName?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
}

export interface PendingOnboardingData {
  provider: Provider;
  providerSubject: string;
  email: string;
  firstName?: string;
  lastName?: string;
  moduleLink?: string;
  expiresInMs: number;
}

export interface AuthIdentityLookupResult {
  found: boolean;
  userId?: string;
  matchedByEmail?: boolean;
}

export class OAuthService {
  constructor(private db: any) {}

  /**
   * Look up existing auth_identity by provider+subject
   * Returns userId if found, undefined otherwise
   */
  async lookupByIdentity(provider: Provider, providerSubject: string): Promise<string | undefined> {
    const [identity] = await this.db
      .select({ userId: auth_identities.userId })
      .from(auth_identities)
      .where(
        and(
          eq(auth_identities.provider, provider),
          eq(auth_identities.providerSubject, providerSubject)
        )
      )
      .limit(1);

    return identity?.userId;
  }

  /**
   * Look up auth_identity by email (for consent matching)
   * Returns userId if found, undefined otherwise
   */
  async lookupByEmail(email: string): Promise<string | undefined> {
    const [identity] = await this.db
      .select({ userId: auth_identities.userId })
      .from(auth_identities)
      .where(eq(auth_identities.email, email))
      .limit(1);

    return identity?.userId;
  }

  /**
   * Find existing user by email in users table
   * Returns full user record if found, undefined otherwise
   * Used for consent verification when OAuth email matches existing account
   */
  async findExistingUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);

    return user;
  }

  /**
   * Create new auth_identity record
   */
  async createIdentity(data: {
    userId: string;
    provider: Provider;
    providerSubject: string;
    email: string;
  }): Promise<void> {
    await this.db.insert(auth_identities).values({
      userId: data.userId,
      provider: data.provider,
      providerSubject: data.providerSubject,
      email: data.email,
    });
  }

  /**
   * Store pending registration (TTL-based, no FK)
   */
  async createPendingRegistration(data: PendingOnboardingData): Promise<string> {
    const id = randomBytes(16).toString("hex");
    const expiresAt = new Date(Date.now() + data.expiresInMs);

    await this.db.insert(pending_registrations).values({
      id,
      email: data.email,
      provider: data.provider,
      providerSubject: data.providerSubject,
      firstName: data.firstName,
      lastName: data.lastName,
      moduleLink: data.moduleLink,
      expiresAt,
    });

    return id;
  }

  /**
   * Get pending registration by ID
   */
  async getPendingRegistration(
    id: string
  ): Promise<typeof pending_registrations.$inferSelect | undefined> {
    const [record] = await this.db
      .select()
      .from(pending_registrations)
      .where(eq(pending_registrations.id, id))
      .limit(1);

    // Check if expired
    if (record && new Date() > record.expiresAt) {
      await this.db.delete(pending_registrations).where(eq(pending_registrations.id, id));
      return undefined;
    }

    return record;
  }

  /**
   * Delete pending registration (on successful completion)
   */
  async deletePendingRegistration(id: string): Promise<void> {
    await this.db.delete(pending_registrations).where(eq(pending_registrations.id, id));
  }

  /**
   * Clean up expired pending registrations (for cron job)
   */
  async cleanupExpiredPendingRegistrations(): Promise<number> {
    const now = new Date();
    await this.db.delete(pending_registrations).where(lt(pending_registrations.expiresAt, now));

    // Note: Drizzle doesn't return row count for delete with postgres driver,
    // so we return 0. In production, use a SELECT first if count is needed.
    return 0;
  }

  /**
   * Activate a tenant module
   */
  async activateModule(params: {
    tenantId: string;
    moduleKey: string;
    activatedBy: string;
    expiresAt?: Date;
  }): Promise<void> {
    await this.db.insert(tenant_modules).values({
      tenantId: params.tenantId,
      moduleKey: params.moduleKey,
      activatedAt: new Date(),
      activatedBy: params.activatedBy,
      expiresAt: params.expiresAt || null,
    });
  }

  /**
   * Check if module is active for tenant
   */
  async isModuleActive(tenantId: string, moduleKey: string): Promise<boolean> {
    const [module] = await this.db
      .select()
      .from(tenant_modules)
      .where(and(eq(tenant_modules.tenantId, tenantId), eq(tenant_modules.moduleKey, moduleKey)))
      .limit(1);

    if (!module) return false;

    // Check expiry
    if (module.expiresAt && new Date() > module.expiresAt) {
      return false;
    }

    return true;
  }
}
