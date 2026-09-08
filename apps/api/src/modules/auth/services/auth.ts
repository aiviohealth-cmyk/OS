import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { refreshTokens, tenants, users } from "@orai/db";
import { and, eq, gt } from "@orai/db";

type LoginInput = { email: string; password: string } | { compositeId: string; password: string };

export class AuthService {
  constructor(private db: any) {}

  async signup(data: {
    tenantName: string;
    tenantSlug: string;
    bundesland: string;
    ikNummer?: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    consentGivenAt: Date;
  }) {
    const {
      tenantName,
      tenantSlug,
      bundesland,
      ikNummer,
      email,
      password,
      firstName,
      lastName,
      consentGivenAt,
    } = data;

    const [existingEmail] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existingEmail) throw new Error("Email already registered");

    const [existingSlug] = await this.db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.slug, tenantSlug))
      .limit(1);
    if (existingSlug) throw new Error("Tenant slug already taken");

    const passwordHash = this.hashPassword(password);

    const { tenantId, userId } = await this.db.transaction(async (tx: any) => {
      const [tenant] = await tx
        .insert(tenants)
        .values({
          name: tenantName,
          slug: tenantSlug,
          bundesland,
          ikNummer: ikNummer ?? null,
        })
        .returning({ id: tenants.id });

      const [user] = await tx
        .insert(users)
        .values({
          tenantId: tenant.id,
          email,
          passwordHash,
          firstName,
          lastName,
          role: "admin",
          active: true,
          consentGivenAt,
        })
        .returning({ id: users.id });

      return { tenantId: tenant.id, userId: user.id };
    });

    return { tenantId, userId };
  }

  /**
   * Complete OAuth-based registration for a new tenant+user.
   * Mirrors the atomic signup transaction but creates a secure random placeholder
   * password because OAuth users do not set a password during onboarding.
   */
  async completeOAuthRegistration(data: {
    tenantName: string;
    tenantSlug: string;
    bundesland: string;
    ikNummer?: string;
    email: string;
    firstName: string;
    lastName: string;
    consentGivenAt: Date;
  }) {
    const {
      tenantName,
      tenantSlug,
      bundesland,
      ikNummer,
      email,
      firstName,
      lastName,
      consentGivenAt,
    } = data;

    const [existingEmail] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existingEmail) throw new Error("Email already registered");

    const [existingSlug] = await this.db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.slug, tenantSlug))
      .limit(1);
    if (existingSlug) throw new Error("Tenant slug already taken");

    // Secure placeholder password — OAuth users authenticate via identity provider
    const placeholderPassword = randomBytes(32).toString("hex");
    const passwordHash = this.hashPassword(placeholderPassword);

    const { tenantId, userId } = await this.db.transaction(async (tx: any) => {
      const [tenant] = await tx
        .insert(tenants)
        .values({
          name: tenantName,
          slug: tenantSlug,
          bundesland,
          ikNummer: ikNummer ?? null,
        })
        .returning({ id: tenants.id });

      const [user] = await tx
        .insert(users)
        .values({
          tenantId: tenant.id,
          email,
          passwordHash,
          firstName,
          lastName,
          role: "admin",
          active: true,
          consentGivenAt,
        })
        .returning({ id: users.id });

      return { tenantId: tenant.id, userId: user.id };
    });

    return { tenantId, userId };
  }

  async login(input: LoginInput) {
    let foundUser: typeof users.$inferSelect | undefined;

    if ("compositeId" in input) {
      const [tenantPart, employeePart] = input.compositeId.split(":");
      const tenantNumber = Number(tenantPart);
      const employeeNumber = Number(employeePart);

      const [tenant] = await this.db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.tenantNumber, tenantNumber))
        .limit(1);

      if (!tenant) {
        throw new Error("Invalid credentials");
      }

      const [user] = await this.db
        .select()
        .from(users)
        .where(and(eq(users.tenantId, tenant.id), eq(users.employeeNumber, employeeNumber)))
        .limit(1);

      foundUser = user;
    } else {
      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      foundUser = user;
    }

    if (!foundUser) {
      throw new Error("Invalid credentials");
    }

    if (!this.verifyPassword(input.password, foundUser.passwordHash)) {
      throw new Error("Invalid credentials");
    }

    if (!foundUser.active) {
      throw new Error("User account is inactive");
    }

    const refreshToken = await this.createRefreshToken(foundUser.id);

    return {
      user: {
        id: foundUser.id,
        email: foundUser.email,
        firstName: foundUser.firstName,
        lastName: foundUser.lastName,
        role: foundUser.role,
        roles: foundUser.roles,
        tenantId: foundUser.tenantId,
      },
      refreshToken,
    };
  }

  async refresh(refreshTokenValue: string) {
    const [tokenRecord] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.token, refreshTokenValue))
      .limit(1);

    if (!tokenRecord) {
      throw new Error("Invalid refresh token");
    }

    if (new Date() > tokenRecord.expiresAt) {
      await this.db.delete(refreshTokens).where(eq(refreshTokens.id, tokenRecord.id));
      throw new Error("Refresh token expired");
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, tokenRecord.userId))
      .limit(1);

    if (!user?.active) {
      throw new Error("User not found or inactive");
    }

    const newRefreshToken = await this.createRefreshToken(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        roles: user.roles,
        tenantId: user.tenantId,
      },
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshTokenValue: string) {
    await this.db.delete(refreshTokens).where(eq(refreshTokens.token, refreshTokenValue));
  }

  async acceptInvite(email: string, inviteToken: string, newPassword: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.active, false)))
      .limit(1);

    if (!user) {
      throw new Error("Invalid invite or already accepted");
    }

    if (!this.verifyPassword(inviteToken, user.passwordHash)) {
      throw new Error("Invalid invite token");
    }

    const newHash = this.hashPassword(newPassword);

    await this.db
      .update(users)
      .set({ passwordHash: newHash, active: true })
      .where(eq(users.id, user.id));

    return { email: user.email!, tenantId: user.tenantId, userId: user.id };
  }

  async inviteStaff(
    tenantId: string,
    email: string,
    role: string,
    firstName: string,
    lastName: string
  ) {
    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), eq(users.tenantId, tenantId)))
      .limit(1);

    if (existing) throw new Error("Email already exists in this organisation");

    // Placeholder hash — user will set password via accept-invite flow
    const inviteToken = randomBytes(32).toString("hex");
    const placeholderHash = this.hashPassword(inviteToken);

    const [user] = await this.db
      .insert(users)
      .values({
        tenantId,
        email,
        passwordHash: placeholderHash,
        firstName,
        lastName,
        role: role as any,
        active: false,
      })
      .returning({ id: users.id });

    return { userId: user!.id, email, role, inviteToken };
  }

  private async createRefreshToken(userId: string) {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.db.insert(refreshTokens).values({
      userId,
      token,
      expiresAt,
    });

    return token;
  }

  private hashPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 32).toString("hex");
    return `${salt}:${hash}`;
  }

  private verifyPassword(password: string, hash: string): boolean {
    const parts = hash.split(":");
    const salt = parts[0]!;
    const storedHash = parts[1]!;
    const computed = scryptSync(password, salt, 32).toString("hex");
    return timingSafeEqual(Buffer.from(computed, "hex"), Buffer.from(storedHash, "hex"));
  }

  async forgotPassword(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      throw new Error("Email not found");
    }

    const resetToken = randomBytes(32).toString("hex");
    const resetTokenHash = this.hashPassword(resetToken);
    const resetTokenExpiry = new Date(Date.now() + 3600000);

    await this.db
      .update(users)
      .set({
        resetTokenHash,
        resetTokenExpiry,
      })
      .where(eq(users.id, user.id));

    return { resetToken, userId: user.id, email: user.email };
  }

  async resetPassword(resetToken: string, newPassword: string) {
    const resetTokenHash = this.hashPassword(resetToken);

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.resetTokenHash, resetTokenHash))
      .limit(1);

    if (!user || !user.resetTokenHash || !user.resetTokenExpiry) {
      throw new Error("Invalid or expired reset token");
    }

    if (new Date() > user.resetTokenExpiry) {
      throw new Error("Reset token expired");
    }

    const newHash = this.hashPassword(newPassword);

    await this.db
      .update(users)
      .set({
        passwordHash: newHash,
        resetTokenHash: null,
        resetTokenExpiry: null,
      })
      .where(eq(users.id, user.id));

    return { userId: user.id, email: user.email };
  }
}
