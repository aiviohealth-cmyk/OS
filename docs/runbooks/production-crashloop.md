# Production CrashLoop Incident Runbook

**Related issue:** GRAAAAAA-4907 (post-mortem GRAAAAAA-4886)
**On-call primary:** CTO
**Escalation:** CEO if unresolved after 30 minutes

---

## Automated Alerting (GRAAAAAA-4907)

Three independent alerting paths will wake the CTO within 5 minutes:

| Source | Trigger | Delay |
|--------|---------|-------|
| Prometheus `AivioPodCrashLoop` | Pod enters `CrashLoopBackOff` state | ≤ 3–4 min |
| Prometheus `AivioAPIDown` | 0 available replicas for 5 min | ≤ 5 min |
| GitHub Actions `monitor-production.yml` | `https://api.aivio.health/health` returns non-200 twice | ≤ 5 min |

All three route to the Paperclip CTO CrashLoop routine → CTO receives a Paperclip issue automatically.

---

## Step 1 — Identify the Failing Pod

SSH to the production server, or run from a machine with kubeconfig:

```bash
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
kubectl get pods -n aivio-production -l app=aivio-api
```

Expected output during incident: pod STATUS will show `CrashLoopBackOff`, `Error`, or `OOMKilled`.

---

## Step 2 — Get Logs

```bash
# Previous container run (most useful — captures the crash reason)
kubectl logs -n aivio-production <pod-name> --previous

# Current logs (if container is briefly running)
kubectl logs -n aivio-production <pod-name>

# All API pods
kubectl logs -n aivio-production -l app=aivio-api --tail=100 --prefix
```

---

## Step 3 — Identify Root Cause

### A) Migration failure

Look for:
- `Error: migration failed`
- `relation "..." does not exist`
- `column "..." does not exist`
- `duplicate key value violates unique constraint`
- `Cannot run migration: ...`

**Action:** Do NOT simply rollback — migration may have partially applied. See **Migration Failure** section below.

### B) OOMKilled

Look for: pod STATUS = `OOMKilled`, or in `kubectl describe pod <pod-name>`:
```
Last State: Terminated  Reason: OOMKilled
```

**Action:** Increase memory limit in `k8s/production/api.yaml` and redeploy. Investigate memory leak separately.

### C) Application startup error

Look for: unhandled exception, missing environment variable, port binding failure.

**Action:** Fix the code/config and redeploy. If urgent, rollback to last good image.

### D) Configuration / secret missing

Look for: `Error: required env var ... not set`, or similar.

**Action:** Check secrets are present: `kubectl get secret aivio-secrets -n aivio-production -o yaml`

---

## Step 4 — Quick Rollback (for deploy-caused crashes)

```bash
kubectl rollout undo deployment/aivio-api -n aivio-production
kubectl rollout status deployment/aivio-api -n aivio-production --timeout=5m
```

**Verify:**
```bash
curl -sf https://api.aivio.health/health && echo "✅ Healthy"
```

---

## Migration Failure Runbook

If logs show migration errors after a deploy:

1. **Stop** — do not run `kubectl rollout undo` blindly. Partial migrations cannot be undone by image rollback.

2. **Identify what ran:** Check migration files in `packages/db/migrations/`. Find the latest migration by number. Check if the migration is idempotent (uses `IF NOT EXISTS`, `IF EXISTS`).

3. **Connect to DB:**
   ```bash
   kubectl exec -it -n aivio-production deployment/aivio-api -- \
     node -e "const {Pool}=require('pg');const p=new Pool({connectionString:process.env.DATABASE_URL});p.query('SELECT id,name,applied_at FROM schema_migrations ORDER BY id DESC LIMIT 10').then(r=>{console.table(r.rows);p.end()})"
   ```

4. **If migration is idempotent:** Fix the code bug and redeploy with a corrected migration.

5. **If migration is non-idempotent and partially applied:** Connect via psql and repair manually:
   ```bash
   kubectl exec -it -n aivio-production deployment/aivio-api -- \
     psql $DATABASE_URL
   ```

6. **After repair:** Redeploy with a fixed migration that detects the partial state and handles it.

---

## Step 5 — Verify Resolution

```bash
# All pods Running
kubectl get pods -n aivio-production -l app=aivio-api

# External health check
curl -sf https://api.aivio.health/health | jq .

# Check restart count is stable
kubectl get pods -n aivio-production -l app=aivio-api \
  -o jsonpath='{range .items[*]}{.metadata.name}{" restarts="}{.status.containerStatuses[0].restartCount}{"\n"}{end}'
```

---

## Step 6 — Post-Incident Comment

Post a comment on the Paperclip incident issue with:
- Root cause
- Fix applied and SHA deployed
- Time-to-detection (from first crash to CTO notification)
- Time-to-resolution
- Any follow-up issues created

---

## Useful Commands Reference

```bash
# Quick namespace overview
kubectl get all -n aivio-production

# Recent events (shows crash reason and timing)
kubectl get events -n aivio-production --sort-by='.lastTimestamp' | tail -30

# Resource usage
kubectl top pods -n aivio-production

# Describe pod (shows CrashLoop reason, exit codes)
kubectl describe pod -n aivio-production -l app=aivio-api

# Force delete stuck pod (use sparingly)
kubectl delete pod -n aivio-production <pod-name> --force --grace-period=0
```
