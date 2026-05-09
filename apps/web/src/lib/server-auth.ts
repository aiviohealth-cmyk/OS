import { cookies } from "next/headers";
import crypto from "node:crypto";

export interface ServerAuthUser {
  userId: string;
  email: string;
  tenantId: string;
  role?: string;
}

/**
 * Decodes and verifies the auth-token JWT cookie for use in Next.js API routes.
 * Returns null if the token is missing or invalid.
 */
export async function getServerAuthUser(): Promise<ServerAuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) return null;

    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts as [string, string, string];
    const secret = process.env["JWT_SECRET"];

    if (secret) {
      // Verify signature when secret is available
      const expected = crypto
        .createHmac("sha256", secret)
        .update(`${header}.${payload}`)
        .digest("base64url");
      if (expected !== signature) return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );

    if (!decoded.userId || !decoded.email || !decoded.tenantId) return null;

    return {
      userId: decoded.userId as string,
      email: decoded.email as string,
      tenantId: decoded.tenantId as string,
      role: decoded.role as string | undefined,
    };
  } catch {
    return null;
  }
}
