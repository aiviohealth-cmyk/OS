import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";
import type { TenantId } from "./types.js";

const connectionString =
  process.env["DATABASE_URL"] ??
  (() => {
    throw new Error("DATABASE_URL environment variable is required");
  })();

const maxConnections = Number(process.env["POSTGRESQL_MAX_CONNECTIONS"]) || 200;
const poolMax = Math.max(4, Math.min(12, Math.floor(maxConnections / 40)));
const tenantPoolMax = Math.max(2, Math.min(4, Math.floor(maxConnections / 80)));

// Global connection pool — shared by all un-scoped queries and tenant proxies
const queryClient = postgres(connectionString, { max: poolMax });
export const db = drizzle(queryClient, { schema });

// Per-tenant pool cache — prevents unbounded pool creation (root cause of GRAAAAAA-11719)
const tenantPools = new Map<TenantId, postgres.Sql<Record<string, unknown>>>();

export function createTenantDb(tenantId: TenantId) {
  let tenantClient = tenantPools.get(tenantId);
  if (!tenantClient) {
    tenantClient = postgres(connectionString, {
      max: tenantPoolMax,
      connection: {
        "app.current_tenant_id": tenantId,
      },
    });
    tenantPools.set(tenantId, tenantClient);
  }
  return drizzle(tenantClient, { schema });
}

// Returns a tenant-scoped drizzle that releases back to the cache when done.
// Use in request handlers — prevents leaked connections from unreleased pools.
export function createReleasableTenantDb(tenantId: TenantId) {
  const tenantClient = postgres(connectionString, {
    max: tenantPoolMax,
    connection: {
      "app.current_tenant_id": tenantId,
    },
  });
  return {
    db: drizzle(tenantClient, { schema }),
    release: () => {
      tenantClient.end();
      tenantPools.delete(tenantId);
    },
  };
}

export function endAllPools(): Promise<undefined[]> {
  const promises: Promise<undefined>[] = [queryClient.end()];
  for (const client of tenantPools.values()) {
    promises.push(client.end());
  }
  tenantPools.clear();
  return Promise.all(promises);
}

export function getTenantPoolCount(): number {
  return tenantPools.size;
}
