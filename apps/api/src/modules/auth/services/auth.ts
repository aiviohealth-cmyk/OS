import { scryptSync, randomBytes } from "node:crypto";
import { users, refreshTokens, tenants } from "@aivio/db";
import { eq, and } from "@aivio/db";

type LoginInput =
  | { email: string; password: string }
  | { compositeId: string; password: string };

export class AuthService {
  constructor(private db: any) {}

  async login(input: LoginInput) {
    let foundUser: (typeof users.$inferSelect) | undefined;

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

    if (!user || !user.active) {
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
        tenantId: user.tenantId,
      },
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshTokenValue: string) {
    await this.db.delete(refreshTokens).where(eq(refreshTokens.token, refreshTokenValue));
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
    return computed === storedHash;
  }
}
