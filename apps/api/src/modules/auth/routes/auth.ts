import { db, refreshTokens, users } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { createHubSpotContact } from "../../hubspot/services/hubspot-client.js";
import { AuthService } from "../services/auth.js";
import { OtpService } from "../services/otp.service.js";
import { WebAuthnService } from "../services/webauthn.service.js";
import { eq } from "drizzle-orm";
import { ResetCodeService } from "../services/reset-code.service.js";
import { requireAdminRole } from "../../../middleware/requireAdminRole.js";

const BUNDESLAENDER = [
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
] as const;

const SignupSchema = z.object({
  tenantName: z.string().min(2).max(255),
  tenantSlug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  bundesland: z.enum(BUNDESLAENDER),
  ikNummer: z.string().optional(),
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  consent: z.boolean(),
});

const LoginSchema = z.union([
  z.object({ email: z.string().email(), password: z.string().min(6) }),
  z.object({
    compositeId: z.string().regex(/^\d+:\d+$/),
    password: z.string().min(6),
  }),
]);

const RefreshSchema = z.object({
  refreshToken: z.string(),
});

const LogoutSchema = z.object({
  refreshToken: z.string(),
});

const InviteStaffSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "coordinator", "caregiver", "billing", "readonly"]),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});

const AcceptInviteSchema = z.object({
  email: z.string().email(),
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

const SendOtpSchema = z.object({
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/),
});

const VerifyOtpSchema = z.object({
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/),
  code: z.string().length(6),
});

const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

const GenerateResetCodeSchema = z.object({
  userId: z.string().uuid(),
});

const VerifyResetCodeSchema = z.object({
  userId: z.string().uuid(),
  code: z.string().length(8),
});

export async function registerAuthRoutes(fastify: any) {
  const authService = new AuthService(db);
  const otpService = new OtpService(db);
  const webauthnService = new WebAuthnService();

  // POST /api/v1/auth/signup
  fastify.post(
    "/api/v1/auth/signup",
    {
      schema: {
        description: "Register a new Pflegedienst (tenant) and admin user",
        tags: ["Auth"],
        body: {
          type: "object",
          required: [
            "tenantName",
            "tenantSlug",
            "bundesland",
            "email",
            "password",
            "firstName",
            "lastName",
            "consent",
          ],
          properties: {
            tenantName: { type: "string", minLength: 2, maxLength: 255 },
            tenantSlug: {
              type: "string",
              minLength: 2,
              maxLength: 100,
              pattern: "^[a-z0-9-]+$",
            },
            bundesland: { type: "string", enum: [...BUNDESLAENDER] },
            ikNummer: { type: "string" },
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 8 },
            firstName: { type: "string", minLength: 1, maxLength: 100 },
            lastName: { type: "string", minLength: 1, maxLength: 100 },
            consent: {
              type: "boolean",
              description: "DSGVO-Einwilligung — muss true sein",
            },
          },
        },
        response: {
          201: {
            type: "object",
            properties: {
              tenantId: { type: "string" },
              userId: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const data = SignupSchema.parse(request.body);
        if (!data.consent) {
          return reply.code(422).send({
            errors: [
              {
                field: "consent",
                message: "DSGVO-Einwilligung ist erforderlich",
              },
            ],
          });
        }
        const result = await authService.signup({
          tenantName: data.tenantName,
          tenantSlug: data.tenantSlug,
          bundesland: data.bundesland,
          ikNummer: data.ikNummer,
          email: data.email,
          password: data.password,
          firstName: data.firstName,
          lastName: data.lastName,
          consentGivenAt: new Date(),
        });
        createHubSpotContact({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
        });
        return reply.code(201).send({
          ...result,
          message: "Registration successful. You can now log in.",
        });
      } catch (error: any) {
        if (
          error.message === "Email already registered" ||
          error.message === "Tenant slug already taken"
        ) {
          return reply.code(409).send({ error: error.message });
        }
        return reply.code(400).send({ error: error.message || "Signup failed" });
      }
    }
  );

  // POST /api/v1/auth/login
  fastify.post(
    "/api/v1/auth/login",
    {
      schema: {
        description: "Login with email or composite-ID (tenantNumber:employeeNumber)",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["password"],
          properties: {
            email: { type: "string" },
            compositeId: { type: "string" },
            password: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              accessToken: { type: "string" },
              refreshToken: { type: "string" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  role: { type: "string" },
                  tenantId: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const parsed = LoginSchema.parse(request.body) as
          | { email: string; password: string }
          | { compositeId: string; password: string };

        const { user, refreshToken } = await authService.login(parsed);

        const accessToken = fastify.jwt.sign(
          {
            id: user.id,
            email: user.email,
            tenantId: user.tenantId,
            role: user.role,
            roles: user.roles || [user.role],
          },
          { expiresIn: "15m" }
        );

        return reply.code(200).send({
          accessToken,
          refreshToken,
          user,
        });
      } catch (error: any) {
        const statusCode = error.message === "Invalid credentials" ? 401 : 400;
        return reply.code(statusCode).send({
          error: error.message || "Authentication failed",
        });
      }
    }
  );

  // POST /api/v1/auth/refresh
  fastify.post(
    "/api/v1/auth/refresh",
    {
      schema: {
        description: "Refresh access token using refresh token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["refreshToken"],
          properties: {
            refreshToken: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              accessToken: { type: "string" },
              refreshToken: { type: "string" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  role: { type: "string" },
                  tenantId: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { refreshToken } = RefreshSchema.parse(request.body);

        const { user, refreshToken: newRefreshToken } = await authService.refresh(refreshToken);

        const accessToken = fastify.jwt.sign(
          {
            id: user.id,
            email: user.email,
            tenantId: user.tenantId,
            role: user.role,
            roles: user.roles || [user.role],
          },
          { expiresIn: "15m" }
        );

        return reply.code(200).send({
          accessToken,
          refreshToken: newRefreshToken,
          user,
        });
      } catch (error: any) {
        return reply.code(401).send({
          error: error.message || "Refresh failed",
        });
      }
    }
  );

  // POST /api/v1/auth/invite — invite a staff member (creates inactive user account)
  fastify.post(
    "/api/v1/auth/invite",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Invite a staff member by email (creates inactive account; email delivery pending DNS setup)",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["email", "role", "firstName", "lastName"],
          properties: {
            email: { type: "string", format: "email" },
            role: {
              type: "string",
              enum: ["admin", "coordinator", "caregiver", "billing", "readonly"],
            },
            firstName: { type: "string", minLength: 1, maxLength: 100 },
            lastName: { type: "string", minLength: 1, maxLength: 100 },
          },
        },
        response: {
          201: {
            type: "object",
            properties: {
              userId: { type: "string" },
              email: { type: "string" },
              role: { type: "string" },
              message: { type: "string" },
              emailSent: { type: "boolean" },
              inviteToken: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const callerRole = (request.user as any).role;
        if (callerRole !== "admin" && callerRole !== "coordinator") {
          return reply.code(403).send({
            error: "Nur Admins und Koordinatoren können Mitarbeitende einladen",
          });
        }

        const { email, role, firstName, lastName } = InviteStaffSchema.parse(request.body);
        const result = await authService.inviteStaff(tenantId, email, role, firstName, lastName);

        let emailSent = false;
        const sendgridApiKey = process.env["SENDGRID_API_KEY"];
        if (sendgridApiKey) {
          const appUrl = process.env["APP_URL"] ?? "https://app.orai.care";
          const inviteUrl = `${appUrl}/invite/accept?token=${result.inviteToken}&email=${encodeURIComponent(result.email)}`;
          try {
            const sgRes = await fetch("https://api.sendgrid.com/v3/mail/send", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${sendgridApiKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                personalizations: [
                  {
                    to: [{ email: result.email, name: `${firstName} ${lastName}` }],
                  },
                ],
                from: { email: "noreply@orai.care", name: "Orai Care" },
                subject: "Einladung zu Orai Care",
                content: [
                  {
                    type: "text/html",
                    value: `<p>Hallo ${firstName},</p><p>Sie wurden von Ihrem Team zu Orai Care eingeladen.</p><p><a href="${inviteUrl}" style="background:#2563eb;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;">Einladung annehmen</a></p><p>Oder kopieren Sie diesen Link: ${inviteUrl}</p>`,
                  },
                ],
              }),
            });
            if (sgRes.ok) {
              emailSent = true;
            } else {
              fastify.log.error({ status: sgRes.status }, "SendGrid: invite email failed");
            }
          } catch (emailErr: any) {
            fastify.log.error({ err: emailErr }, "SendGrid: invite email error");
          }
        }

        const payload: Record<string, unknown> = {
          userId: result.userId,
          email: result.email,
          role: result.role,
          message: emailSent
            ? "Einladungsmail wurde versendet."
            : "Einladung gespeichert. E-Mail-Zustellung erfolgt nach DNS-Konfiguration.",
          emailSent,
        };
        if (!emailSent) {
          payload.inviteToken = result.inviteToken;
        }
        return reply.code(201).send(payload);
      } catch (error: any) {
        const statusCode = error.message?.includes("already exists") ? 409 : 400;
        return reply.code(statusCode).send({ error: error.message || "Einladung fehlgeschlagen" });
      }
    }
  );

  // POST /api/v1/auth/invite/accept — set password and activate an invited user
  fastify.post(
    "/api/v1/auth/invite/accept",
    {
      schema: {
        description: "Accept an invite: verify token, set new password, activate user",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["email", "token", "newPassword"],
          properties: {
            email: { type: "string", format: "email" },
            token: { type: "string" },
            newPassword: { type: "string", minLength: 8 },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              email: { type: "string" },
              tenantId: { type: "string" },
              userId: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { email, token, newPassword } = AcceptInviteSchema.parse(request.body);
        const result = await authService.acceptInvite(email, token, newPassword);
        return reply.code(200).send(result);
      } catch (error: any) {
        const statusCode =
          error.message === "Invalid invite token" ||
          error.message === "Invalid invite or already accepted"
            ? 400
            : 400;
        return reply.code(statusCode).send({ error: error.message || "Invite acceptance failed" });
      }
    }
  );

  // POST /api/v1/auth/logout
  fastify.post(
    "/api/v1/auth/logout",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Logout and invalidate refresh token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["refreshToken"],
          properties: {
            refreshToken: { type: "string" },
          },
        },
        response: {
          204: {
            description: "Successfully logged out",
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { refreshToken } = LogoutSchema.parse(request.body);

        await authService.logout(refreshToken);

        return reply.code(204).send();
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Logout failed",
        });
      }
    }
  );

  // POST /api/v1/auth/send-otp
  fastify.post(
    "/api/v1/auth/send-otp",
    {
      config: { rateLimit: { max: 5, timeWindow: "10 minutes" } },
      schema: {
        description: "Send OTP code via SMS",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["phoneNumber"],
          properties: {
            phoneNumber: { type: "string", pattern: "^\\+[1-9]\\d{1,14}$" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              expiresIn: { type: "number" },
              message: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { phoneNumber } = SendOtpSchema.parse(request.body);
        const tenantId = (request.user as any)?.tenantId;

        if (!tenantId) {
          return reply.code(401).send({ error: "Unauthorized" });
        }

        const result = await otpService.createOtp(phoneNumber, tenantId);

        return reply.code(200).send({
          success: result.success,
          expiresIn: result.expiresIn,
          message: "OTP sent successfully",
        });
      } catch (error: any) {
        const statusCode = error.message === "Too many OTP requests" ? 429 : 400;
        return reply.code(statusCode).send({
          error: error.message || "Failed to send OTP",
        });
      }
    }
  );

  // POST /api/v1/auth/verify-otp
  fastify.post(
    "/api/v1/auth/verify-otp",
    {
      config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },
      schema: {
        description: "Verify OTP code",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["phoneNumber", "code"],
          properties: {
            phoneNumber: { type: "string", pattern: "^\\+[1-9]\\d{1,14}$" },
            code: { type: "string", minLength: 6, maxLength: 6 },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              verified: { type: "boolean" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { phoneNumber, code } = VerifyOtpSchema.parse(request.body);
        const tenantId = (request.user as any)?.tenantId;

        if (!tenantId) {
          return reply.code(401).send({ error: "Unauthorized" });
        }

        const result = await otpService.verifyOtp(phoneNumber, code, tenantId);

        return reply.code(200).send(result);
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to verify OTP",
        });
      }
    }
  );

  // POST /api/v1/auth/webauthn/registration-options
  fastify.post(
    "/api/v1/auth/webauthn/registration-options",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Generate WebAuthn registration options",
        tags: ["Auth", "WebAuthn"],
        response: {
          200: {
            type: "object",
            properties: {
              challenge: { type: "string" },
              rp: { type: "object" },
              user: { type: "object" },
              pubKeyCredParams: { type: "array" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as any;
        const options = await webauthnService.generateRegistrationOptions(
          user.id,
          user.email,
          `${user.firstName} ${user.lastName}`
        );

        return reply.code(200).send(options);
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to generate registration options",
        });
      }
    }
  );

  // POST /api/v1/auth/webauthn/verify-registration
  fastify.post(
    "/api/v1/auth/webauthn/verify-registration",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Verify WebAuthn registration response",
        tags: ["Auth", "WebAuthn"],
        body: {
          type: "object",
          required: ["id", "rawId", "response"],
          properties: {
            id: { type: "string" },
            rawId: { type: "string" },
            response: {
              type: "object",
              properties: {
                clientDataJSON: { type: "string" },
                attestationObject: { type: "string" },
                transports: { type: "array", items: { type: "string" } },
              },
            },
            type: { type: "string" },
            clientExtensionResults: { type: "object" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              verified: { type: "boolean" },
              credentialId: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as any;
        const response = request.body as any;

        const result = await webauthnService.verifyRegistration(user.id, response);

        return reply.code(200).send(result);
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to verify registration",
        });
      }
    }
  );

  // POST /api/v1/auth/webauthn/authentication-options
  fastify.post(
    "/api/v1/auth/webauthn/authentication-options",
    {
      schema: {
        description: "Generate WebAuthn authentication options",
        tags: ["Auth", "WebAuthn"],
        response: {
          200: {
            type: "object",
            properties: {
              challenge: { type: "string" },
              allowCredentials: { type: "array" },
              userVerification: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const options = await webauthnService.generateAuthenticationOptions();

        return reply.code(200).send(options);
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to generate authentication options",
        });
      }
    }
  );

  // POST /api/v1/auth/webauthn/verify-authentication
  fastify.post(
    "/api/v1/auth/webauthn/verify-authentication",
    {
      schema: {
        description: "Verify WebAuthn authentication and return JWT tokens",
        tags: ["Auth", "WebAuthn"],
        body: {
          type: "object",
          required: ["id", "rawId", "response"],
          properties: {
            id: { type: "string" },
            rawId: { type: "string" },
            response: {
              type: "object",
              properties: {
                clientDataJSON: { type: "string" },
                authenticatorData: { type: "string" },
                signature: { type: "string" },
                userHandle: { type: "string" },
              },
            },
            type: { type: "string" },
            clientExtensionResults: { type: "object" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              accessToken: { type: "string" },
              refreshToken: { type: "string" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  role: { type: "string" },
                  tenantId: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const response = request.body as any;

        const { userId } = await webauthnService.verifyAuthentication(response);

        const userRecord = await db.select().from(users).where(eq(users.id, userId)).limit(1);

        if (!userRecord || userRecord.length === 0) {
          throw new Error("User not found");
        }

        const user = userRecord[0];

        const accessToken = fastify.jwt.sign(
          {
            id: user.id,
            email: user.email,
            tenantId: user.tenantId,
            role: user.role,
            roles: user.roles || [user.role],
          },
          { expiresIn: "15m" }
        );

        const refreshTokenRecord = await db
          .insert(refreshTokens)
          .values({
            userId: user.id,
            token: randomBytes(32).toString("hex"),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          })
          .returning({ token: refreshTokens.token });

        return reply.code(200).send({
          accessToken,
          refreshToken: refreshTokenRecord[0].token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            tenantId: user.tenantId,
          },
        });
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to verify authentication",
        });
      }
    }
  );

  // POST /api/v1/auth/reset-code/generate
  fastify.post(
    "/api/v1/auth/reset-code/generate",
    {
      onRequest: [fastify.authenticate, requireAdminRole],
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
      schema: {
        description: "Generate one-time password reset code (admin only)",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              code: { type: "string" },
              expiresAt: { type: "string", format: "date-time" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const resetCodeService = new ResetCodeService(db);
        const { userId } = GenerateResetCodeSchema.parse(request.body);

        const { code, expiresAt } = await resetCodeService.generateResetCode(userId);

        return reply.code(200).send({
          code,
          expiresAt: expiresAt.toISOString(),
        });
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to generate reset code",
        });
      }
    }
  );

  // POST /api/v1/auth/reset-code/verify
  fastify.post(
    "/api/v1/auth/reset-code/verify",
    {
      config: { rateLimit: { max: 10, timeWindow: "15 minutes" } },
      schema: {
        description: "Verify reset code and get reset token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["userId", "code"],
          properties: {
            userId: { type: "string", format: "uuid" },
            code: { type: "string", minLength: 8, maxLength: 8 },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              resetToken: { type: "string" },
              error: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const resetCodeService = new ResetCodeService(db);
        const { userId, code } = VerifyResetCodeSchema.parse(request.body);

        const result = await resetCodeService.verifyResetCode(userId, code);

        if (!result.success) {
          return reply.code(401).send({
            success: false,
            error: result.error,
          });
        }

        const resetToken = fastify.jwt.sign(
          { userId: result.userId, email: result.email, type: "password_reset" },
          { expiresIn: "15m" }
        );

        return reply.code(200).send({
          success: true,
          resetToken,
        });
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to verify reset code",
        });
      }
    }
  );

  // POST /api/v1/auth/forgot-password
  fastify.post(
    "/api/v1/auth/forgot-password",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute",
          keyGenerator: (req: FastifyRequest) => (req.body as any)?.email ?? req.ip,
        },
      },
      schema: {
        description: "Request password reset email",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", format: "email" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { email } = ForgotPasswordSchema.parse(request.body);

        await authService.forgotPassword(email);

        return reply.code(200).send({
          message: "If the email exists, a password reset link has been sent.",
        });
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Failed to process password reset request",
        });
      }
    }
  );

  // POST /api/v1/auth/reset-password
  fastify.post(
    "/api/v1/auth/reset-password",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "15 minutes",
        },
      },
      schema: {
        description: "Reset password with token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["token", "newPassword"],
          properties: {
            token: { type: "string" },
            newPassword: { type: "string", minLength: 8 },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { token, newPassword } = ResetPasswordSchema.parse(request.body);

        await authService.resetPassword(token, newPassword);

        return reply.code(200).send({
          message: "Password has been reset successfully.",
        });
      } catch (error: any) {
        const statusCode =
          error.message === "Invalid or expired reset token" ||
          error.message === "Reset token expired"
            ? 401
            : 400;
        return reply.code(statusCode).send({
          error: error.message || "Failed to reset password",
        });
      }
    }
  );
}
