import { createHmac, createPrivateKey, randomBytes, sign, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { OAuthService } from "../services/oauth.service.js";
import { AuthService } from "../services/auth.js";
import { db as dbInstance, eq, users } from "@orai/db";
import type { User } from "@orai/db";

const PROVIDERS = ["google", "microsoft", "apple", "email"] as const;
type Provider = (typeof PROVIDERS)[number];

const OAUTH_STATE_COOKIE = "oauth_state";
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const OAuthStartSchema = z.object({
  redirectUri: z.string().url().optional(),
  moduleLink: z.string().optional(),
});

const OAuthCompleteRegistrationSchema = z.object({
  pendingId: z.string().uuid(),
  tenantName: z.string().min(2).max(255),
  tenantSlug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  bundesland: z.enum([
    "BW",
    "BY",
    "BE",
    "BB",
    "HB",
    "HH",
    "HE",
    "MV",
    "NI",
    "NW",
    "RP",
    "SL",
    "SN",
    "ST",
    "SH",
    "TH",
  ]),
  ikNummer: z.string().optional(),
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  consent: z.boolean(),
});

const OAuthConsentLinkSchema = z.object({
  pendingId: z.string().uuid(),
  password: z.string().min(1),
});

interface OIDCTokenResponse {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

interface OIDCUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
  oid?: string;
  nonce?: string;
}

interface OAuthStatePayload {
  provider: Provider;
  state: string;
  nonce: string;
  moduleLink?: string;
  iat: number;
  exp: number;
}

function getOAuthSecret(): string {
  const secret = process.env["JWT_SECRET"] || "test-secret";
  return secret;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf-8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf-8");
}

function signOAuthState(payloadBase64: string): string {
  return createHmac("sha256", getOAuthSecret()).update(payloadBase64).digest("hex");
}

function createSignedOAuthCookie(
  provider: Provider,
  state: string,
  nonce: string,
  moduleLink?: string
): string {
  const now = Date.now();
  const payload: OAuthStatePayload = {
    provider,
    state,
    nonce,
    moduleLink,
    iat: now,
    exp: now + OAUTH_STATE_TTL_MS,
  };

  const payloadBase64 = base64UrlEncode(JSON.stringify(payload));
  const signature = signOAuthState(payloadBase64);
  const value = `${payloadBase64}.${signature}`;

  const isSecure = process.env["NODE_ENV"] === "production";
  const maxAgeSec = Math.floor(OAUTH_STATE_TTL_MS / 1000);

  return `${OAUTH_STATE_COOKIE}=${encodeURIComponent(value)}; HttpOnly; Path=/api/v1/auth/oauth; SameSite=Lax${isSecure ? "; Secure" : ""}; Max-Age=${maxAgeSec}`;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;

  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const name = trimmed.slice(0, idx);
    const value = trimmed.slice(idx + 1);
    cookies[name] = decodeURIComponent(value);
  }

  return cookies;
}

function clearOAuthStateCookie(): string {
  return `${OAUTH_STATE_COOKIE}=; HttpOnly; Path=/api/v1/auth/oauth; SameSite=Lax; Max-Age=0`;
}

function verifyOAuthStateCookie(
  cookieValue: string,
  expectedProvider: Provider,
  expectedState: string
): OAuthStatePayload {
  const lastDot = cookieValue.lastIndexOf(".");
  if (lastDot === -1) {
    throw new Error("Invalid OAuth state cookie");
  }

  const payloadBase64 = cookieValue.slice(0, lastDot);
  const signature = cookieValue.slice(lastDot + 1);

  const expectedSignature = signOAuthState(payloadBase64);
  if (
    signature.length !== expectedSignature.length ||
    !timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expectedSignature, "hex"))
  ) {
    throw new Error("Invalid OAuth state signature");
  }

  const payload: OAuthStatePayload = JSON.parse(base64UrlDecode(payloadBase64));

  if (payload.provider !== expectedProvider) {
    throw new Error("OAuth provider mismatch");
  }

  if (payload.state !== expectedState) {
    throw new Error("OAuth state mismatch");
  }

  if (Date.now() > payload.exp) {
    throw new Error("OAuth state expired");
  }

  return payload;
}

function getAllowedModuleLinks(): string[] {
  const env = process.env["OAUTH_MODULE_LINK_ALLOWLIST"] ?? "voice-agent";
  return env
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function validateModuleLink(moduleLink: string | undefined): string | undefined {
  if (!moduleLink) return undefined;
  const allowed = getAllowedModuleLinks();
  if (!allowed.includes(moduleLink)) {
    throw new Error(`Invalid module link: ${moduleLink}`);
  }
  return moduleLink;
}

function readModuleLink(input: { moduleLink?: string; module?: string }): string | undefined {
  return input.moduleLink ?? input.module;
}

function getFrontendCallbackUrl(provider: Provider, path?: string): string {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  return `${appUrl}/auth/callback/${provider}${path ?? ""}`;
}

function buildFrontendCallbackRedirect(
  reply: FastifyReply,
  provider: Provider,
  result: {
    status: "existing_user" | "pending_registration" | "requires_consent";
    accessToken?: string;
    user?: any;
    pendingId?: string;
    existingEmail?: string;
    profile?: { firstName?: string; lastName?: string; email?: string };
    module?: string;
    error?: string;
  }
): FastifyReply {
  const params = new URLSearchParams();
  params.set("status", result.status);

  if (result.accessToken) {
    params.set("accessToken", result.accessToken);
  }
  if (result.user) {
    params.set("user", encodeURIComponent(JSON.stringify(result.user)));
  }
  if (result.pendingId) {
    params.set("pendingId", result.pendingId);
  }
  if (result.existingEmail) {
    params.set("existingEmail", result.existingEmail);
  }
  if (result.profile) {
    params.set("profile", encodeURIComponent(JSON.stringify(result.profile)));
  }
  if (result.module) {
    params.set("module", result.module);
  }
  if (result.error) {
    params.set("error", result.error);
  }

  const redirectUrl = getFrontendCallbackUrl(provider, `?${params.toString()}`);
  void reply.header("Set-Cookie", clearOAuthStateCookie());
  return reply.redirect(redirectUrl);
}

export async function registerOAuthRoutes(fastify: any) {
  const oauthService = new OAuthService(dbInstance);
  const authService = new AuthService(dbInstance);

  // GET /api/v1/auth/oauth/:provider/start
  fastify.get(
    "/api/v1/auth/oauth/:provider/start",
    {
      schema: {
        description: "Start OAuth flow with provider",
        tags: ["Auth", "OAuth"],
        params: {
          type: "object",
          required: ["provider"],
          properties: { provider: { type: "string", enum: PROVIDERS } },
        },
        querystring: {
          type: "object",
          properties: {
            redirectUri: { type: "string" },
            moduleLink: { type: "string" },
            module: { type: "string" },
          },
        },
        response: {
          302: { description: "Redirect to provider OAuth page" },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = request.params as { provider: string };
      const query = request.query as {
        redirectUri?: string;
        moduleLink?: string;
        module?: string;
      };

      const provider = params.provider as Provider;
      if (!PROVIDERS.includes(provider)) {
        return reply.code(400).send({ error: "Invalid provider" });
      }

      const moduleLink = readModuleLink(query);
      try {
        validateModuleLink(moduleLink);
      } catch (error: any) {
        return reply.code(400).send({ error: error.message });
      }

      const appUrl = process.env.APP_URL || "http://localhost:3000";
      const callbackUrl = `${appUrl}/api/v1/auth/oauth/${provider}/callback`;

      const state = randomBytes(16).toString("hex");
      const nonce = randomBytes(16).toString("hex");

      const clientId = process.env[`${provider.toUpperCase()}_CLIENT_ID`];
      if (!clientId) {
        return reply
          .code(500)
          .send({ error: `${provider.toUpperCase()}_CLIENT_ID not configured` });
      }

      const stateCookie = createSignedOAuthCookie(provider, state, nonce, moduleLink);
      void reply.header("Set-Cookie", stateCookie);

      let authUrl: string;

      switch (provider) {
        case "google":
          authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
            client_id: clientId,
            redirect_uri: callbackUrl,
            response_type: "code",
            scope: "openid email profile",
            state,
            nonce,
            access_type: "offline",
            prompt: "consent",
          }).toString()}`;
          break;

        case "microsoft": {
          const tenantId = process.env.MICROSOFT_TENANT_ID || "common";
          authUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?${new URLSearchParams(
            {
              client_id: clientId,
              redirect_uri: callbackUrl,
              response_type: "code",
              scope: "openid profile email offline_access",
              state,
              nonce,
            }
          ).toString()}`;
          break;
        }

        case "apple":
          authUrl = `https://appleid.apple.com/auth/authorize?${new URLSearchParams({
            client_id: clientId,
            redirect_uri: callbackUrl,
            response_type: "code",
            response_mode: "form_post",
            scope: "name email",
            state,
            nonce,
          }).toString()}`;
          break;

        default:
          return reply.code(400).send({ error: "Provider not supported" });
      }

      return reply.redirect(authUrl);
    }
  );

  // GET /api/v1/auth/oauth/:provider/callback
  fastify.get(
    "/api/v1/auth/oauth/:provider/callback",
    {
      schema: {
        description: "OAuth callback handler",
        tags: ["Auth", "OAuth"],
        params: {
          type: "object",
          required: ["provider"],
          properties: { provider: { type: "string", enum: PROVIDERS } },
        },
        querystring: {
          type: "object",
          properties: {
            code: { type: "string" },
            state: { type: "string" },
            error: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = request.params as { provider: string };
      const query = request.query as { code?: string; state?: string; error?: string };
      const provider = params.provider as Provider;

      if (query.error) {
        return reply.code(400).send({ error: query.error });
      }

      if (!query.state) {
        void reply.header("Set-Cookie", clearOAuthStateCookie());
        return reply.code(400).send({ error: "Missing state parameter" });
      }

      const cookies = parseCookies(request.headers.cookie);
      const stateCookieValue = cookies[OAUTH_STATE_COOKIE];
      if (!stateCookieValue) {
        return reply.code(400).send({ error: "Missing OAuth state cookie" });
      }

      let statePayload: OAuthStatePayload;
      try {
        statePayload = verifyOAuthStateCookie(stateCookieValue, provider, query.state);
      } catch (error: any) {
        void reply.header("Set-Cookie", clearOAuthStateCookie());
        return reply.code(400).send({ error: `Invalid OAuth state: ${error.message}` });
      }

      try {
        await handleOAuthCallback(fastify, provider, query.code!, statePayload, reply);
        return;
      } catch (error: any) {
        fastify.log.error({ err: error }, "OAuth callback failed");
        return buildFrontendCallbackRedirect(reply, provider, {
          status: "pending_registration",
          error: error.message || "OAuth failed",
        });
      }
    }
  );

  // POST /api/v1/auth/oauth/:provider/callback (Apple form_post)
  fastify.post(
    "/api/v1/auth/oauth/:provider/callback",
    {
      schema: {
        description: "OAuth callback handler (Apple form_post)",
        tags: ["Auth", "OAuth"],
        params: {
          type: "object",
          required: ["provider"],
          properties: { provider: { type: "string", enum: PROVIDERS } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = request.params as { provider: string };
      const body = request.body as any;
      const provider = params.provider as Provider;

      if (body.error) {
        return reply.code(400).send({ error: body.error });
      }

      if (!body.state) {
        void reply.header("Set-Cookie", clearOAuthStateCookie());
        return reply.code(400).send({ error: "Missing state parameter" });
      }

      const cookies = parseCookies(request.headers.cookie);
      const stateCookieValue = cookies[OAUTH_STATE_COOKIE];
      if (!stateCookieValue) {
        return reply.code(400).send({ error: "Missing OAuth state cookie" });
      }

      let statePayload: OAuthStatePayload;
      try {
        statePayload = verifyOAuthStateCookie(stateCookieValue, provider, body.state);
      } catch (error: any) {
        void reply.header("Set-Cookie", clearOAuthStateCookie());
        return reply.code(400).send({ error: `Invalid OAuth state: ${error.message}` });
      }

      try {
        await handleOAuthCallback(fastify, provider, body.code, statePayload, reply);
        return;
      } catch (error: any) {
        fastify.log.error({ err: error }, "OAuth callback failed");
        return buildFrontendCallbackRedirect(reply, provider, {
          status: "pending_registration",
          error: error.message || "OAuth failed",
        });
      }
    }
  );

  // POST /api/v1/auth/oauth/complete-registration
  fastify.post(
    "/api/v1/auth/oauth/complete-registration",
    {
      schema: {
        description: "Complete onboarding from a pending OAuth registration",
        tags: ["Auth", "OAuth"],
        body: {
          type: "object",
          required: ["pendingId", "tenantName", "tenantSlug", "bundesland", "consent"],
          properties: {
            pendingId: { type: "string", format: "uuid" },
            tenantName: { type: "string", minLength: 2, maxLength: 255 },
            tenantSlug: { type: "string", minLength: 2, maxLength: 100, pattern: "^[a-z0-9-]+$" },
            bundesland: {
              type: "string",
              enum: [
                "BW",
                "BY",
                "BE",
                "BB",
                "HB",
                "HH",
                "HE",
                "MV",
                "NI",
                "NW",
                "RP",
                "SL",
                "SN",
                "ST",
                "SH",
                "TH",
              ],
            },
            ikNummer: { type: "string" },
            firstName: { type: "string", minLength: 1, maxLength: 100 },
            lastName: { type: "string", minLength: 1, maxLength: 100 },
            consent: { type: "boolean" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const data = OAuthCompleteRegistrationSchema.parse(request.body);

        if (!data.consent) {
          return reply.code(422).send({ error: "DSGVO consent is required" });
        }

        const pending = await oauthService.getPendingRegistration(data.pendingId);
        if (!pending) {
          return reply.code(400).send({ error: "Pending registration not found or expired" });
        }

        // Check if this pending registration is for an existing user (email match scenario)
        // Existing users must use /consent-link endpoint instead
        const existingUser = await oauthService.findExistingUserByEmail(pending.email);
        if (existingUser) {
          return reply.code(400).send({
            error: "Email already registered. Please use the consent flow to link your account.",
            requiresConsent: true,
            email: pending.email,
          });
        }

        const firstName = data.firstName ?? pending.firstName ?? "";
        const lastName = data.lastName ?? pending.lastName ?? "";

        const { tenantId, userId } = await authService.completeOAuthRegistration({
          tenantName: data.tenantName,
          tenantSlug: data.tenantSlug,
          bundesland: data.bundesland,
          ikNummer: data.ikNummer,
          email: pending.email,
          firstName,
          lastName,
          consentGivenAt: new Date(),
        });

        await oauthService.createIdentity({
          userId,
          provider: pending.provider as Provider,
          providerSubject: pending.providerSubject,
          email: pending.email,
        });

        if (pending.moduleLink) {
          const validatedModuleLink = validateModuleLink(pending.moduleLink);
          if (validatedModuleLink) {
            await oauthService.activateModule({
              tenantId,
              moduleKey: validatedModuleLink,
              activatedBy: userId,
            });
          }
        }

        await oauthService.deletePendingRegistration(data.pendingId);

        const userRecord = await dbInstance
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        if (userRecord.length === 0) {
          throw new Error("User not found after registration");
        }

        const user = userRecord[0];
        return reply.code(201).send(await buildTokenResponse(fastify, authService, user));
      } catch (error: any) {
        fastify.log.error({ err: error }, "OAuth complete-registration failed");
        if (
          error.message === "Email already registered" ||
          error.message === "Tenant slug already taken"
        ) {
          return reply.code(409).send({ error: error.message });
        }
        return reply.code(400).send({ error: error.message || "Complete registration failed" });
      }
    }
  );

  // POST /api/v1/auth/oauth/consent-link
  fastify.post(
    "/api/v1/auth/oauth/consent-link",
    {
      schema: {
        description: "Approve linking an OAuth identity to an existing account",
        tags: ["Auth", "OAuth"],
        body: {
          type: "object",
          required: ["pendingId", "password"],
          properties: {
            pendingId: { type: "string", format: "uuid" },
            password: { type: "string", minLength: 1 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const data = OAuthConsentLinkSchema.parse(request.body);

        const pending = await oauthService.getPendingRegistration(data.pendingId);
        if (!pending) {
          return reply.code(400).send({ error: "Pending registration not found or expired" });
        }

        const { user: existingUser } = await authService.login({
          email: pending.email,
          password: data.password,
        });

        await oauthService.createIdentity({
          userId: existingUser.id,
          provider: pending.provider as Provider,
          providerSubject: pending.providerSubject,
          email: pending.email,
        });

        await oauthService.deletePendingRegistration(data.pendingId);

        return reply.code(200).send({
          ...(await buildTokenResponse(fastify, authService, existingUser)),
          identityLinked: true,
        });
      } catch (error: any) {
        fastify.log.error({ err: error }, "OAuth consent-link failed");
        if (
          error.message === "Invalid credentials" ||
          error.message === "User account is inactive"
        ) {
          return reply.code(401).send({ error: error.message });
        }
        return reply.code(400).send({ error: error.message || "Consent link failed" });
      }
    }
  );

  async function handleOAuthCallback(
    fastifyInstance: any,
    provider: Provider,
    code: string,
    statePayload: OAuthStatePayload,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    const clientId = process.env[`${provider.toUpperCase()}_CLIENT_ID`];
    const clientSecret = process.env[`${provider.toUpperCase()}_CLIENT_SECRET`];
    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const callbackUrl = `${appUrl}/api/v1/auth/oauth/${provider}/callback`;

    let tokenResponse: OIDCTokenResponse;
    let userInfo: OIDCUserInfo;

    switch (provider) {
      case "google":
        tokenResponse = await exchangeCodeForToken({
          url: "https://oauth2.googleapis.com/token",
          clientId: clientId!,
          clientSecret: clientSecret!,
          code,
          redirectUri: callbackUrl,
        });
        if (tokenResponse.id_token) {
          userInfo = decodeIdToken(tokenResponse.id_token, clientId!, [
            "https://accounts.google.com",
            "accounts.google.com",
          ]);
        } else {
          userInfo = await fetchUserInfo({
            url: "https://www.googleapis.com/oauth2/v3/userinfo",
            accessToken: tokenResponse.access_token,
          });
        }
        break;

      case "microsoft": {
        const tenantId = process.env.MICROSOFT_TENANT_ID || "common";
        tokenResponse = await exchangeCodeForToken({
          url: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
          clientId: clientId!,
          clientSecret: clientSecret!,
          code,
          redirectUri: callbackUrl,
        });
        if (!tokenResponse.id_token) {
          throw new Error("No id_token from Microsoft");
        }
        userInfo = decodeIdToken(tokenResponse.id_token, clientId!, [
          `https://login.microsoftonline.com/${tenantId}/v2.0`,
          "https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad/v2.0",
        ]);
        break;
      }

      case "apple":
        tokenResponse = await exchangeCodeForToken({
          url: "https://appleid.apple.com/auth/token",
          clientId: clientId!,
          clientSecret: buildAppleClientSecret(),
          code,
          redirectUri: callbackUrl,
        });
        if (tokenResponse.id_token) {
          userInfo = decodeAppleIdToken(tokenResponse.id_token, clientId!, statePayload.nonce);
        } else {
          throw new Error("No id_token from Apple");
        }
        break;

      default:
        throw new Error("Provider not supported");
    }

    const providerSubject = userInfo.sub || userInfo.oid;
    const email = userInfo.email;

    if (!providerSubject) {
      throw new Error("Provider did not return a stable subject identifier");
    }
    if (!email) {
      throw new Error("Provider did not return an email address");
    }

    // Step 1: identity already exists -> login
    const existingUserId = await oauthService.lookupByIdentity(provider, providerSubject);
    if (existingUserId) {
      const userRecord = await dbInstance
        .select()
        .from(users)
        .where(eq(users.id, existingUserId))
        .limit(1);
      if (userRecord.length === 0) {
        throw new Error("User not found");
      }
      const tokenPayload = await buildTokenResponse(fastifyInstance, authService, userRecord[0]);
      return buildFrontendCallbackRedirect(reply, provider, {
        status: "existing_user",
        accessToken: tokenPayload.accessToken,
        user: tokenPayload.user,
      });
    }

    // Step 2: email matches existing user -> require explicit consent (no auto-link)
    const emailMatchUser = await oauthService.findExistingUserByEmail(email);
    if (emailMatchUser) {
      const pendingId = await oauthService.createPendingRegistration({
        provider,
        providerSubject,
        email,
        firstName: userInfo.given_name || userInfo.name?.split(" ")[0],
        lastName: userInfo.family_name || userInfo.name?.split(" ")[1],
        moduleLink: statePayload.moduleLink,
        expiresInMs: 24 * 60 * 60 * 1000,
      });

      return buildFrontendCallbackRedirect(reply, provider, {
        status: "requires_consent",
        pendingId,
        existingEmail: email,
        module: statePayload.moduleLink,
      });
    }

    // Step 3: new user -> pending registration for onboarding wizard
    const pendingId = await oauthService.createPendingRegistration({
      provider,
      providerSubject,
      email,
      firstName: userInfo.given_name || userInfo.name?.split(" ")[0],
      lastName: userInfo.family_name || userInfo.name?.split(" ")[1],
      moduleLink: statePayload.moduleLink,
      expiresInMs: 24 * 60 * 60 * 1000,
    });

    return buildFrontendCallbackRedirect(reply, provider, {
      status: "pending_registration",
      pendingId,
      profile: {
        firstName: userInfo.given_name || userInfo.name?.split(" ")[0],
        lastName: userInfo.family_name || userInfo.name?.split(" ")[1],
        email,
      },
      module: statePayload.moduleLink,
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async function exchangeCodeForToken(params: {
    url: string;
    clientId: string;
    clientSecret: string;
    code: string;
    redirectUri: string;
  }): Promise<OIDCTokenResponse> {
    const response = await fetch(params.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: params.clientId,
        client_secret: params.clientSecret,
        code: params.code,
        redirect_uri: params.redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Token exchange failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  /**
   * Fetch user info from OIDC endpoint
   */
  async function fetchUserInfo(params: {
    url: string;
    accessToken: string;
  }): Promise<OIDCUserInfo> {
    const response = await fetch(params.url, {
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`UserInfo failed: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Decode a generic OIDC ID token and verify issuer/audience/expiration.
   * Returns normalized OIDCUserInfo with sub/oid/email mapped.
   */
  function decodeIdToken(
    idToken: string,
    expectedAud: string,
    expectedIssuers: string[]
  ): OIDCUserInfo {
    const [headerPart, payloadPart] = idToken.split(".");
    if (!headerPart || !payloadPart) {
      throw new Error("Invalid ID token format");
    }

    let payload: any;
    try {
      payload = JSON.parse(base64UrlDecode(payloadPart));
    } catch (error) {
      throw new Error("Failed to decode ID token payload");
    }

    // Verify issuer
    if (!expectedIssuers.includes(payload.iss)) {
      throw new Error(`Invalid ID token issuer: ${payload.iss}`);
    }

    // Verify audience
    if (payload.aud !== expectedAud) {
      throw new Error("Invalid ID token audience");
    }

    // Verify expiration
    if (payload.exp && Date.now() > payload.exp * 1000) {
      throw new Error("ID token has expired");
    }

    // Microsoft uses `oid` as the stable user identifier; Google/Apple use `sub`.
    // `preferred_username` is common for Microsoft when email is not in the token.
    return {
      sub: payload.sub,
      email: payload.email || payload.preferred_username,
      email_verified: payload.email_verified,
      given_name: payload.given_name,
      family_name: payload.family_name,
      name: payload.name,
      oid: payload.oid,
      nonce: payload.nonce,
    };
  }

  /**
   * Decode Apple ID token and verify claims
   */
  function decodeAppleIdToken(
    idToken: string,
    expectedAud: string,
    expectedNonce: string
  ): OIDCUserInfo {
    const [headerPart, payloadPart] = idToken.split(".");
    if (!headerPart || !payloadPart) {
      throw new Error("Invalid ID token format");
    }

    let payload: any;
    try {
      payload = JSON.parse(base64UrlDecode(payloadPart));
    } catch (error) {
      throw new Error("Failed to decode Apple ID token payload");
    }

    // Verify issuer
    if (payload.iss !== "https://appleid.apple.com") {
      throw new Error("Invalid Apple ID token issuer");
    }

    // Verify audience
    if (payload.aud !== expectedAud) {
      throw new Error("Invalid Apple ID token audience");
    }

    // Verify expiration
    if (payload.exp && Date.now() > payload.exp * 1000) {
      throw new Error("Apple ID token has expired");
    }

    // Verify nonce if provided
    if (expectedNonce && payload.nonce !== expectedNonce) {
      throw new Error("Apple ID token nonce mismatch");
    }

    return {
      sub: payload.sub,
      email: payload.email,
      email_verified: payload.email_verified,
      given_name: payload.given_name,
      family_name: payload.family_name,
      name: payload.name,
      oid: payload.sub,
      nonce: payload.nonce,
    };
  }

  /**
   * Build a signed JWT client_secret for Apple Sign-In.
   * Apple does not provide a static client_secret — instead it must be
   * generated server-side as an ES256-signed JWT with:
   *   - iss: Apple Team ID
   *   - kid: Apple Key ID (in JWT header)
   *   - sub: Apple Services ID (= client_id)
   *   - aud: https://appleid.apple.com
   *   - exp: <= 6 months from now
   *
   * Expects env vars:
   *   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_CLIENT_ID, APPLE_PRIVATE_KEY
   * (APPLE_PRIVATE_KEY = PEM content of the .p8 file)
   */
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
      exp: now + 86400 * 180, // 6 months max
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

  /**
   * Build standard JWT token response for authenticated user
   */
  async function buildTokenResponse(
    fastifyInstance: any,
    authService: AuthService,
    user: any
  ): Promise<any> {
    const token = await fastifyInstance.jwt.sign({
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }
}
