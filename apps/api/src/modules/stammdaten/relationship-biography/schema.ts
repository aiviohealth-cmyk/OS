import { z } from "zod";

// Fix for module resolution in Node16

export const createRelationshipBiographySchema = z.object({
  biografieText: z.string().nullable(),
  bezugspersonId: z.string().uuid().nullable().optional(),
});

export const updateRelationshipBiographySchema = z.object({
  biografieText: z.string().nullable().optional(),
  bezugspersonId: z.string().uuid().nullable().optional(),
});

export type CreateRelationshipBiographyInput = z.infer<typeof createRelationshipBiographySchema>;
export type UpdateRelationshipBiographyInput = z.infer<typeof updateRelationshipBiographySchema>;
