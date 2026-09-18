// Re-export db client and helpers
export {
  db,
  createTenantDb,
  createReleasableTenantDb,
  endAllPools,
  getTenantPoolCount,
} from "./client.js";
export { runMigrations } from "./migrate.js";

// Re-export all schema tables and types
export * from "./schema/index.js";

// Re-export drizzle-orm operators for convenience (used by API routes)
export {
  eq,
  and,
  or,
  not,
  gt,
  gte,
  lt,
  lte,
  ne,
  inArray,
  notInArray,
  isNull,
  isNotNull,
  like,
  ilike,
  between,
  exists,
  notExists,
  sql,
  asc,
  desc,
  count,
  sum,
  avg,
  max,
  min,
} from "drizzle-orm";

// Re-export types
export type { TenantId } from "./types.js";
export { asTenantId } from "./types.js";

// Re-export GKV data utilities
export * from "./gkvData.js";

// Re-export Qualifikationskatalog canonical reference data and types (GRAAAAAA-15279)
export * from "./qualifikationskatalogData.js";
