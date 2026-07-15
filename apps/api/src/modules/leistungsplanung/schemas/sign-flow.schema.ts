import { z } from "zod";

export const signTokenPayloadSchema = z.object({
  patientId: z.string(),
  leistungsplanungId: z.string(),
  tenantId: z.string(),
  purpose: z.literal("kv_sign"),
});

export const confirmSignatureSchema = z.object({
  signatureSvg: z.string().optional(),
  signaturePng: z.string().optional(),
  signerName: z.string().optional(),
});

export const aiFindingSchema = z.object({
  type: z.string(),
  severity: z.enum(["info", "warning", "error"]),
  title: z.string(),
  description: z.string(),
  recommendation: z.string().optional(),
});

export const aiOptimizeResponseSchema = z.object({
  findings: z.array(aiFindingSchema),
});

export type SignTokenPayload = z.infer<typeof signTokenPayloadSchema>;
export type ConfirmSignatureInput = z.infer<typeof confirmSignatureSchema>;
export type AiFinding = z.infer<typeof aiFindingSchema>;
