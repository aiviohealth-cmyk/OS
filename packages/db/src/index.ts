export { db, createTenantDb, createReleasableTenantDb } from "./client.js";
export { runMigrations } from "./migrate.js";
export * from "./schema/index.js";
export { asTenantId } from "./types.js";
export type { TenantId } from "./types.js";
// Re-export commonly used Drizzle operators so consumers don't need drizzle-orm as a direct dep
export {
  eq,
  and,
  or,
  not,
  ne,
  sql,
  desc,
  asc,
  count,
  inArray,
  gte,
  lte,
  isNull,
  isNotNull,
  max,
  min,
  sum,
  avg,
} from "drizzle-orm";
