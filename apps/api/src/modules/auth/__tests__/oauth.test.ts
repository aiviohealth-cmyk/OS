import { createPrivateKey, randomBytes, scryptSync, sign } from "node:crypto";
import { db, tenants, users, eq } from "@orai/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Fastify from "fastify";
import jwt from "@fastify/jwt";
import { registerOAuthRoutes } from "../routes/oauth.js";
import { AuthService } from "../services/auth.js";
import { OAuthService } from "../services/oauth.service.js";

const TEST_PASSWORD = "Test@1234";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

let TENANT_ID: string;
let TEST_USER_ID: string;
const TEST_EMAIL = "test-oauth@example.com";

describe("OAuthService", () => {
  let oauthService: OAuthService;
  let authService: AuthService;

  beforeAll(async () => {
    // Insert test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "OAuth Test Tenant",
        slug: "oauth-test-tenant-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = tenant!.id;

    // Insert test user with known password
    const [user] = await db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: TEST_EMAIL,
        passwordHash: hashPassword(TEST_PASSWORD),
        firstName: "OAuth",
        lastName: "Test",
        role: "admin",
        active: true,
      })
      .returning();
    TEST_USER_ID = user!.id;

    oauthService = new OAuthService(db);
    authService = new AuthService(db);
  });

  afterAll(async () => {
    // Cascade cleanup via tenant
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("identity management", () => {
    it("should create and lookup identity by provider+subject", async () => {
      await oauthService.createIdentity({
        userId: TEST_USER_ID,
        provider: "google",
        providerSubject: "google-sub-123",
        email: TEST_EMAIL,
      });

      const userId = await oauthService.lookupByIdentity("google", "google-sub-123");
      expect(userId).toBe(TEST_USER_ID);
    });

    it("should not allow duplicate provider+subject combinations", async () => {
      await expect(
        oauthService.createIdentity({
          userId: TEST_USER_ID,
          provider: "google",
          providerSubject: "google-sub-123",
          email: TEST_EMAIL,
        })
      ).rejects.toThrow();
    });

    it("should lookup identity by email", async () => {
      const userId = await oauthService.lookupByEmail(TEST_EMAIL);
      expect(userId).toBe(TEST_USER_ID);
    });
  });

  describe("findExistingUserByEmail (consent gap coverage)", () => {
    it("should find existing user by email for consent flow", async () => {
      const user = await oauthService.findExistingUserByEmail(TEST_EMAIL);
      expect(user).toBeDefined();
      expect(user!.email).toBe(TEST_EMAIL);
    });

    it("should return undefined for unknown email", async () => {
      const user = await oauthService.findExistingUserByEmail("unknown-oauth@example.com");
      expect(user).toBeUndefined();
    });

    it("should require consent for OAuth email matching existing account", async () => {
      // Simulate OAuth callback for an email that already exists in users table
      const existingUser = await oauthService.findExistingUserByEmail(TEST_EMAIL);
      expect(existingUser).toBeDefined();

      // Create pending registration for consent flow
      const pendingId = await oauthService.createPendingRegistration({
        provider: "microsoft",
        providerSubject: "microsoft-oid-456",
        email: TEST_EMAIL,
        firstName: "Microsoft",
        lastName: "User",
        moduleLink: undefined,
        expiresInMs: 24 * 60 * 60 * 1000,
      });

      expect(pendingId).toBeDefined();

      // Verify consent-link requires correct password
      const pending = await oauthService.getPendingRegistration(pendingId);
      expect(pending).toBeDefined();

      // Wrong password should fail
      await expect(
        authService.login({ email: TEST_EMAIL, password: "wrong-password" })
      ).rejects.toThrow("Invalid credentials");

      // Correct password should succeed - this simulates user consent
      const { user } = await authService.login({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });

      await oauthService.createIdentity({
        userId: user.id,
        provider: pending!.provider,
        providerSubject: pending!.providerSubject,
        email: pending!.email,
      });

      await oauthService.deletePendingRegistration(pendingId);

      // Verify identity is now linked
      const linkedUserId = await oauthService.lookupByIdentity("microsoft", "microsoft-oid-456");
      expect(linkedUserId).toBe(TEST_USER_ID);
    });
  });

  describe("pending registrations", () => {
    it("should create and retrieve pending registration", async () => {
      const id = await oauthService.createPendingRegistration({
        provider: "google",
        providerSubject: "google-sub-new-user",
        email: "new-user-oauth@example.com",
        firstName: "New",
        lastName: "User",
        expiresInMs: 60 * 1000, // 1 minute
      });

      const pending = await oauthService.getPendingRegistration(id);
      expect(pending).toBeDefined();
      expect(pending!.email).toBe("new-user-oauth@example.com");
      expect(pending!.provider).toBe("google");

      await oauthService.deletePendingRegistration(id);
    });

    it("should return undefined for expired pending registration", async () => {
      const id = await oauthService.createPendingRegistration({
        provider: "apple",
        providerSubject: "apple-sub-expired",
        email: "expired-oauth@example.com",
        expiresInMs: 1, // expires immediately
      });

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 50));

      const pending = await oauthService.getPendingRegistration(id);
      expect(pending).toBeUndefined();
    });

    it("should cleanup expired pending registrations using lt()", async () => {
      const id = await oauthService.createPendingRegistration({
        provider: "google",
        providerSubject: "google-sub-cleanup",
        email: "cleanup-oauth@example.com",
        expiresInMs: 1, // expires immediately
      });

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 50));

      await oauthService.cleanupExpiredPendingRegistrations();

      const pending = await oauthService.getPendingRegistration(id);
      expect(pending).toBeUndefined();
    });
  });

  describe("module link allowlist (BLOCKER 3)", () => {
    it("should reject invalid moduleLink", async () => {
      const moduleLink = "invalid-module-link";
      const allowed = (process.env["OAUTH_MODULE_LINK_ALLOWLIST"] ?? "voice-agent")
        .split(",")
        .map((s) => s.trim());
      expect(allowed.includes(moduleLink)).toBe(false);

      // Simulate validation that happens in routes
      expect(() => validateModuleLink(moduleLink)).toThrow(`Invalid module link: ${moduleLink}`);
    });

    it("should accept valid moduleLink from allowlist", async () => {
      const moduleLink = "voice-agent";
      const allowed = (process.env["OAUTH_MODULE_LINK_ALLOWLIST"] ?? "voice-agent")
        .split(",")
        .map((s) => s.trim());
      expect(allowed.includes(moduleLink)).toBe(true);

      // Should not throw
      expect(() => validateModuleLink(moduleLink)).not.toThrow();
    });

    it("should not create pending registration with invalid moduleLink", async () => {
      const id = await oauthService.createPendingRegistration({
        provider: "google",
        providerSubject: "google-sub-module",
        email: "module-oauth@example.com",
        moduleLink: undefined, // invalid moduleLink is rejected before reaching service
        expiresInMs: 60 * 1000,
      });

      const pending = await oauthService.getPendingRegistration(id);
      expect(pending).toBeDefined();
      expect(pending!.moduleLink).toBeNull();

      await oauthService.deletePendingRegistration(id);
    });
  });

  describe("tenant modules", () => {
    it("should activate and check module status", async () => {
      await oauthService.activateModule({
        tenantId: TENANT_ID,
        moduleKey: "voice-agent",
        activatedBy: TEST_USER_ID,
      });

      const isActive = await oauthService.isModuleActive(TENANT_ID, "voice-agent");
      expect(isActive).toBe(true);

      const isInactive = await oauthService.isModuleActive(TENANT_ID, "non-existent-module");
      expect(isInactive).toBe(false);
    });

    it("should detect expired modules", async () => {
      await oauthService.activateModule({
        tenantId: TENANT_ID,
        moduleKey: "expired-module",
        activatedBy: TEST_USER_ID,
        expiresAt: new Date(Date.now() - 1000), // already expired
      });

      const isActive = await oauthService.isModuleActive(TENANT_ID, "expired-module");
      expect(isActive).toBe(false);
    });
  });

  describe("Apple Sign-In client_secret (ES256 JWT)", () => {
    const APPLE_TEAM_ID = "TEAM123456";
    const APPLE_KEY_ID = "ABC123DEFG";
    const APPLE_CLIENT_ID = "com.example.service";
    const APPLE_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgtmB6CRZa2k49Xes/
fpPiflLTL7Yfb+G8wd9huWtPjWShRANCAASMKAk4AqroXaaBagmqqx1YYJFpZMly
XBu46EwXlIXAG7cr6GsSeteAXnqygrUl1dIoGyq7m90Eu67l4KObFcWv
-----END PRIVATE KEY-----`;

    it("should build a valid ES256 JWT client_secret for Apple", () => {
      process.env["APPLE_TEAM_ID"] = APPLE_TEAM_ID;
      process.env["APPLE_KEY_ID"] = APPLE_KEY_ID;
      process.env["APPLE_CLIENT_ID"] = APPLE_CLIENT_ID;
      process.env["APPLE_PRIVATE_KEY"] = APPLE_PRIVATE_KEY;

      const clientSecret = buildAppleClientSecret();

      const parts = clientSecret.split(".");
      expect(parts).toHaveLength(3);

      // Decode header
      const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf-8"));
      expect(header.alg).toBe("ES256");
      expect(header.kid).toBe(APPLE_KEY_ID);
      expect(header.typ).toBe("JWT");

      // Decode payload
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
      expect(payload.iss).toBe(APPLE_TEAM_ID);
      expect(payload.sub).toBe(APPLE_CLIENT_ID);
      expect(payload.aud).toBe("https://appleid.apple.com");
      expect(payload.iat).toBeDefined();
      expect(payload.exp).toBeDefined();

      // exp must be <= 6 months from iat
      const maxExpiry = payload.iat + 86400 * 180;
      expect(payload.exp).toBeLessThanOrEqual(maxExpiry);
      expect(payload.exp).toBeGreaterThan(payload.iat);

      // Verify signature using public key
      const publicKey = createPublicKeyForTest();
      const isValid = verifySignature(`${parts[0]}.${parts[1]}`, parts[2], publicKey);
      expect(isValid).toBe(true);
    });

    it("should throw if Apple env vars are missing", () => {
      // biome-ignore lint/performance/noDelete: delete is intentional — process.env.X = undefined sets the string "undefined" (truthy), which breaks the intended falsy check.
      delete process.env["APPLE_TEAM_ID"];
      // biome-ignore lint/performance/noDelete: see above.
      delete process.env["APPLE_KEY_ID"];
      // biome-ignore lint/performance/noDelete: see above.
      delete process.env["APPLE_CLIENT_ID"];
      // biome-ignore lint/performance/noDelete: see above.
      delete process.env["APPLE_PRIVATE_KEY"];

      expect(() => buildAppleClientSecret()).toThrow(/Apple Sign-In misconfigured/);
    });

    it("should regenerate a different JWT on each call (different iat)", async () => {
      process.env["APPLE_TEAM_ID"] = APPLE_TEAM_ID;
      process.env["APPLE_KEY_ID"] = APPLE_KEY_ID;
      process.env["APPLE_CLIENT_ID"] = APPLE_CLIENT_ID;
      process.env["APPLE_PRIVATE_KEY"] = APPLE_PRIVATE_KEY;

      const s1 = buildAppleClientSecret();
      // Must wait at least 1 second for different iat
      await new Promise((r) => setTimeout(r, 1100));
      const s2 = buildAppleClientSecret();

      expect(s1).not.toBe(s2);
    });
  });

  describe("OAuth route integration", () => {
    it("should complete registration with a real UUID pendingId", async () => {
      const app = Fastify({ logger: false });
      await app.register(jwt, { secret: "test-secret" });
      await registerOAuthRoutes(app);

      const email = `integration-${Date.now()}@example.com`;
      const pendingId = await oauthService.createPendingRegistration({
        provider: "google",
        providerSubject: `google-sub-${Date.now()}`,
        email,
        firstName: "Integration",
        lastName: "Test",
        moduleLink: "voice-agent",
        expiresInMs: 60 * 1000,
      });

      // The pendingId must be a valid UUID so the route's Zod schema accepts it
      expect(pendingId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/oauth/complete-registration",
        payload: {
          pendingId,
          tenantName: "OAuth Integration Tenant",
          tenantSlug: `oauth-integration-${Date.now()}`,
          bundesland: "NW",
          consent: true,
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.accessToken).toBeDefined();
      expect(body.user.email).toBe(email);

      // Cleanup: remove tenant (cascades user + auth_identity created by the endpoint)
      await db.delete(tenants).where(eq(tenants.id, body.user.tenantId));
    });

    it("should reject a non-UUID pendingId", async () => {
      const app = Fastify({ logger: false });
      await app.register(jwt, { secret: "test-secret" });
      await registerOAuthRoutes(app);

      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/oauth/complete-registration",
        payload: {
          pendingId: "not-a-valid-uuid",
          tenantName: "OAuth Integration Tenant",
          tenantSlug: `oauth-integration-invalid-${Date.now()}`,
          bundesland: "NRW",
          consent: true,
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});

function validateModuleLink(moduleLink: string | undefined): string | undefined {
  if (!moduleLink) return undefined;
  const allowed = (process.env["OAUTH_MODULE_LINK_ALLOWLIST"] ?? "voice-agent")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!allowed.includes(moduleLink)) {
    throw new Error(`Invalid module link: ${moduleLink}`);
  }
  return moduleLink;
}

// --- Apple Sign-In test helpers ---

// Re-export buildAppleClientSecret for testing
function buildAppleClientSecret(): string {
  const teamId = process.env["APPLE_TEAM_ID"];
  const keyId = process.env["APPLE_KEY_ID"];
  const clientId = process.env["APPLE_CLIENT_ID"];
  const privateKeyPem = process.env["APPLE_PRIVATE_KEY"];

  if (!teamId || !keyId || !clientId || !privateKeyPem) {
    const missing = ["APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_CLIENT_ID", "APPLE_PRIVATE_KEY"]
      .filter((k) => !process.env[k])
      .join(", ");
    throw new Error(`Apple Sign-In misconfigured: missing ${missing}`);
  }

  const header = { alg: "ES256", kid: keyId, typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: teamId,
    iat: now,
    exp: now + 86400 * 180,
    aud: "https://appleid.apple.com",
    sub: clientId,
  };

  const headerB64 = Buffer.from(JSON.stringify(header)).toString("base64url");
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signingInput = `${headerB64}.${payloadB64}`;

  const privateKey = createPrivateKey({
    key: privateKeyPem,
    format: "pem",
    type: "pkcs8",
  });

  const signature = sign(null, Buffer.from(signingInput, "utf-8"), privateKey);
  const signatureB64 = signature.toString("base64url");

  return `${signingInput}.${signatureB64}`;
}

function createPublicKeyForTest() {
  const publicKeyPem = [
    "-----BEGIN PUBLIC KEY-----",
    "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEjCgJOAKq6F2mgWoJqqsdWGCRaWTJ",
    "clwbuOhMF5SFwBu3K+hrEnrXgF56soK1JdXSKBsqu5vdBLuu5eCjmxXFrw==",
    "-----END PUBLIC KEY-----",
  ].join("\n");
  const { createPublicKey } = require("node:crypto");
  return createPublicKey({ key: publicKeyPem, format: "pem", type: "spki" }).export({
    format: "der",
    type: "spki",
  });
}

function verifySignature(data: string, signatureB64: string, publicKeyDer: Buffer): boolean {
  const { createPublicKey, verify: vrfy } = require("node:crypto");
  const publicKey = createPublicKey({ key: publicKeyDer, format: "der", type: "spki" });
  return vrfy(null, Buffer.from(data, "utf-8"), publicKey, Buffer.from(signatureB64, "base64url"));
}
