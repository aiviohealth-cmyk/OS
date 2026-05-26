import { db, relationshipBiography } from "@aivio/db";
import { and, eq, isNull } from "drizzle-orm";
import type {
  CreateRelationshipBiographyInput,
  UpdateRelationshipBiographyInput,
} from "./schema.js";

export const createRelationshipBiography = async (
  tenantId: string,
  clientId: string,
  data: CreateRelationshipBiographyInput
) => {
  const [result] = await db
    .insert(relationshipBiography)
    .values({
      tenantId,
      clientId,
      ...data,
    })
    .returning();

  return result;
};

export const getRelationshipBiography = async (tenantId: string, clientId: string) => {
  const [result] = await db
    .select()
    .from(relationshipBiography)
    .where(
      and(
        eq(relationshipBiography.tenantId, tenantId),
        eq(relationshipBiography.clientId, clientId),
        isNull(relationshipBiography.deletedAt)
      )
    );

  return result;
};

export const updateRelationshipBiography = async (
  tenantId: string,
  clientId: string,
  data: UpdateRelationshipBiographyInput
) => {
  const [result] = await db
    .update(relationshipBiography)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(relationshipBiography.tenantId, tenantId),
        eq(relationshipBiography.clientId, clientId),
        isNull(relationshipBiography.deletedAt)
      )
    )
    .returning();

  return result;
};
