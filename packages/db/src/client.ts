import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import type { TenantId } from "./types.js";

const connectionString =
  process.env["DATABASE_URL"] ??
  (() => {
    throw new Error("DATABASE_URL environment variable is required");
  })();

// Global connection pool
const queryClient = postgres(connectionString, { max: 10 });
export const db = drizzle(queryClient, { schema });

// Create a tenant-scoped DB connection using PostgreSQL RLS
// Sets app.current_tenant_id for the session, which RLS policies reference
export async function createTenantDb(tenantId: TenantId) {
  const tenantClient = postgres(connectionString, {
    max: 5,
    connection: {
      // RLS: every query in this connection will be scoped to this tenant
      "app.current_tenant_id": tenantId,
    },
  });
  return drizzle(tenantClient, { schema });
}

// Same as createTenantDb but returns a release() function to close the pool.
// Use this in request handlers where the pool must not outlive the request.
export function createReleasableTenantDb(tenantId: TenantId) {
  const tenantClient = postgres(connectionString, {
    max: 5,
    connection: {
      "app.current_tenant_id": tenantId,
    },
  });
  return {
    db: drizzle(tenantClient, { schema }),
    release: () => tenantClient.end(),
  };
}
