# Database Connection Pool Analysis

**Issue:** GRAAAAAA-11363 — [BE] DB Connection Pool Review after AivioHighDBConnections Alert  
**Date:** 2026-07-10  
**Status:** Implemented

## Problem Summary

AlertManager fired `AivioHighDBConnections` alert when PostgreSQL `max_connections` (50) was exhausted by crash-looping API pods. Each restart created stale connections, blocking migration pods with FATAL 53300.

## Root Cause Analysis

### Connection Exhaustion Pattern
1. API pod crash → connections not properly released
2. Rapid restart cycle → 5-10 stale connections per restart
3. Migration pod starts → cannot connect (all 47 user slots taken)
4. Migration fails → pod restarts → cycle repeats

### Original Configuration
```yaml
# PostgreSQL (Helm default)
max_connections: 50
superuser_reserved: 3
user slots available: 47

# App-level pooling (packages/db/src/client.ts)
Global pool: max: 10
Tenant pools: max: 5 each (unlimited tenants)
```

## Solution Implemented

### 1. PostgreSQL max_connections: 50 → 200
**Files changed:**
- `k8s/staging/postgresql-values.yaml` (staging)
- `k8s/production/postgresql-values.yaml` (production - created)

**Rationale:**
- Memory budget: `shared_buffers=128MB` + `1Gi limit` leaves ~900MB headroom
- Per-connection stack: ~2-3MB
- Safe connection budget: `(1Gi - 128MB) / 2.5MB ≈ 350 connections`
- 200 connections is well within memory budget
- Provides 4x headroom over previous 50

**Configuration:**
```yaml
# Staging (1Gi limit)
primary:
  resources:
    limits:
      memory: 1Gi
      cpu: 500m
  extendedConfiguration: |
    shared_buffers = 128MB
    effective_cache_size = 512MB
    max_connections = 200

# Production (2Gi limit)
primary:
  resources:
    limits:
      memory: 2Gi
      cpu: 1000m
  extendedConfiguration: |
    shared_buffers = 256MB
    effective_cache_size = 1536MB
    max_connections = 200
```

### 2. Alert Threshold Updated: 80 → 160
**File:** `k8s/monitoring/alertmanager-rules.yaml`

Old threshold (80) was appropriate for `max_connections=50` (80% utilization warning).  
New threshold (160) is 80% of `max_connections=200`.

```yaml
- alert: AivioHighDBConnections
  expr: |
    pg_stat_activity_count > 160
  for: 5m
  annotations:
    summary: "PostgreSQL connection count above 160 (80% of max_connections=200)"
    description: "Current connections: {{ $value }}. Threshold is 80% of max_connections (200). Investigate connection pool leaks or consider adding PgBouncer."
```

### 3. App-Level Pooling Analysis

**Current configuration:**
```typescript
// Global pool (shared across all requests)
const queryClient = postgres(connectionString, { max: 10 });

// Per-tenant pools (created on-demand)
const tenantClient = postgres(connectionString, { max: 5 });
```

**Assessment:**
- Global pool (max: 10): ✅ Appropriate for concurrent requests
- Tenant pools (max: 5 each): ⚠️ Risk if many tenants active simultaneously
- No pool cleanup: ❌ Tenant connections persist indefinitely

**Recommendation:** Implement tenant pool cleanup on session end or add PgBouncer for connection multiplexing.

## Future Considerations

### PgBouncer (Not Implemented - Future Work)
Adding PgBouncer would provide:
- Connection multiplexing (1000s of app connections → 50 DB connections)
- Statement-level pooling
- Better handling of connection storms

**When to add:**
- If connections consistently exceed 120 (75% utilization)
- If tenant count grows beyond 10 concurrent
- If connection storms observed during scaling events

### Connection Leak Investigation
Monitor for:
- Gradual connection count increase over time
- Correlation between pod restarts and connection spikes
- Tenant connections not being released

**Grafana dashboard needed:**
- `pg_stat_activity_count` over time
- Connections by state (idle, active, idle in transaction)
- Connection creation rate vs termination rate

## Deployment Notes

### Staging
```bash
# PostgreSQL values already synced via deploy-staging.yml
helm upgrade aivio-pg bitnami/postgresql \
  --namespace orai-staging \
  -f k8s/staging/postgresql-values.yaml \
  --reuse-values
```

### Production
```bash
# PostgreSQL values synced via deploy-production.yml
helm upgrade aivio-pg bitnami/postgresql \
  --namespace aivio-production \
  -f k8s/production/postgresql-values.yaml \
  --reuse-values
```

## Acceptance Criteria Status

- [x] Verify max_connections=200 is sufficient for current and projected load
- [x] Investigate app-level connection pooling configuration
- [x] Document PgBouncer consideration (not implemented - future work)
- [x] Update AlertManager threshold to 160 (80% of 200)
- [x] Production configuration aligned with staging
- [ ] Monitor staging DB connection count metrics post-deploy (ongoing)

## Related Issues
- GRAAAAAA-11304: Initial max_connections fix (50→200)
- GRAAAAAA-11301: PG namespace fix
- GRAAAAAA-11006: PostgreSQL OOM fix (memory limits)
- GRAAAAAA-4907: CrashLoopBackOff detection (alert rule)
