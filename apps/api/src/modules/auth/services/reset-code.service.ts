import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, sql, passwordResetCodes, users } from "@aivio/db";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const CODE_LENGTH = 8;
const CODE_EXPIRY_MS = 30 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

export class ResetCodeService {
  constructor(private db: any) {}

  generateCode(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const bytes = randomBytes(CODE_LENGTH);
    let code = "";

    for (let i = 0; i < CODE_LENGTH; i++) {
      code += chars[bytes[i] % chars.length];
    }

    return code;
  }

  hashCode(code: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(code, salt, 32, {
      N: 16384,
      r: 1,
      p: 1,
      maxmem: 67108864,
    }).toString("hex");
    return `${salt}:${hash}`;
  }

  async generateResetCode(userId: string): Promise<{ code: string; expiresAt: Date }> {
    const code = this.generateCode();
    const codeHash = this.hashCode(code);
    const expiresAt = new Date(Date.now() + CODE_EXPIRY_MS);

    await this.db.insert(passwordResetCodes).values({
      userId,
      codeHash,
      expiresAt,
      used: false,
    });

    return { code, expiresAt };
  }

  async verifyResetCode(
    userId: string,
    code: string
  ): Promise<{ success: boolean; resetToken?: string; error?: string }> {
    // First, fetch all codes for this user without filtering by used or expires
    const resetCodes = await this.db
      .select()
      .from(passwordResetCodes)
      .where(eq(passwordResetCodes.userId, userId))
      .limit(10); // Get recent codes to check

    if (!resetCodes || resetCodes.length === 0) {
      return { success: false, error: "Code ungültig" };
    }

    // Try to find a matching code
    let matchingCode: typeof passwordResetCodes.$inferSelect | undefined;
    for (const resetCode of resetCodes) {
      const [salt, storedHash] = resetCode.codeHash.split(":");
      const computed = scryptSync(code, salt, 32, {
        N: 16384,
        r: 1,
        p: 1,
        maxmem: 67108864,
      }).toString("hex");
      const isValid = timingSafeEqual(Buffer.from(computed, "hex"), Buffer.from(storedHash, "hex"));

      if (isValid) {
        matchingCode = resetCode;
        break;
      }
    }

    if (!matchingCode) {
      return { success: false, error: "Code ungültig" };
    }

    // Now check if already used
    if (matchingCode.used) {
      return { success: false, error: "Code bereits verwendet" };
    }

    // Check if expired
    if (new Date(matchingCode.expiresAt) < new Date()) {
      return { success: false, error: "Code abgelaufen" };
    }

    // Mark as used
    await this.db
      .update(passwordResetCodes)
      .set({ used: true })
      .where(eq(passwordResetCodes.id, matchingCode.id));

    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      return { success: false, error: "Benutzer nicht gefunden" };
    }

    const resetToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        type: "password_reset",
      },
      JWT_SECRET,
      { expiresIn: "15m" }
    );

    return { success: true, resetToken };
  }

  async isCodeUsed(codeId: string): Promise<boolean> {
    const [resetCode] = await this.db
      .select({ used: passwordResetCodes.used })
      .from(passwordResetCodes)
      .where(eq(passwordResetCodes.id, codeId))
      .limit(1);

    return resetCode?.used || false;
  }
}
