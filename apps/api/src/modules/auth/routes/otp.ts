import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { OtpService } from "../services/otp.js";
import { db } from "@aivio/db";

const SendOtpSchema = z.object({
  phoneNumber: z.string().regex(/^\\+?[1-9]\\d{1,14}$/, "Invalid phone number format"),
  tenantId: z.string().min(1),
});

const VerifyOtpSchema = z.object({
  phoneNumber: z.string().regex(/^\\+?[1-9]\\d{1,14}$/, "Invalid phone number format"),
  otpCode: z.string().length(6, "OTP code must be 6 digits"),
  tenantId: z.string().min(1),
});

export async function registerOtpRoutes(fastify: any) {
  const otpService = new OtpService(db);

  // POST /api/v1/auth/otp/send
  fastify.post(
    "/api/v1/auth/otp/send",
    {
      schema: {
        description: "Send OTP code to phone number",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["phoneNumber", "tenantId"],
          properties: {
            phoneNumber: {
              type: "string",
              description: "E.164 formatted phone number",
            },
            tenantId: { type: "string", description: "Tenant ID" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
            },
          },
          400: {
            type: "object",
            properties: {
              error: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { phoneNumber, tenantId } = SendOtpSchema.parse(request.body);

        // Ensure phone number is in E.164 format
        const formattedNumber = phoneNumber.startsWith("+") ? phoneNumber : `+${phoneNumber}`;

        const result = await otpService.sendOtp(formattedNumber, tenantId);

        if (result.success) {
          return reply.code(200).send(result);
        }
        return reply.code(400).send({ error: result.message });
      } catch (error: any) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({ error: error.errors[0].message });
        }
        return reply.code(500).send({ error: "Internal server error" });
      }
    }
  );

  // POST /api/v1/auth/otp/verify
  fastify.post(
    "/api/v1/auth/otp/verify",
    {
      schema: {
        description: "Verify OTP code",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["phoneNumber", "otpCode", "tenantId"],
          properties: {
            phoneNumber: {
              type: "string",
              description: "E.164 formatted phone number",
            },
            otpCode: { type: "string", description: "6-digit OTP code" },
            tenantId: { type: "string", description: "Tenant ID" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
            },
          },
          400: {
            type: "object",
            properties: {
              error: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { phoneNumber, otpCode, tenantId } = VerifyOtpSchema.parse(request.body);

        // Ensure phone number is in E.164 format
        const formattedNumber = phoneNumber.startsWith("+") ? phoneNumber : `+${phoneNumber}`;

        const result = await otpService.verifyOtp(formattedNumber, otpCode, tenantId);

        if (result.success) {
          return reply.code(200).send(result);
        }
        return reply.code(400).send({ error: result.message });
      } catch (error: any) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({ error: error.errors[0].message });
        }
        return reply.code(500).send({ error: "Internal server error" });
      }
    }
  );
}
