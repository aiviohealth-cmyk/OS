import { sql } from "drizzle-orm";
import { db } from "../client.js";
import { supportDocuments } from "../schema/support_chat.js";

/**
 * Search support documents by vector similarity with tenant isolation
 * @param embedding - The query embedding vector (1536 dimensions)
 * @param tenantId - The current tenant's UUID
 * @param limit - Maximum number of results to return (default: 5)
 * @returns Array of support documents ordered by similarity
 */
export async function searchSupportDocuments(
  embedding: number[],
  tenantId: string,
  limit: number = 5
) {
  return await db
    .select()
    .from(supportDocuments)
    .where(sql`tenant_scope IN ('global', 'tenant:' || ${tenantId})`)
    .orderBy(sql`embedding <=> ${JSON.stringify(embedding)}::vector`)
    .limit(limit);
}
