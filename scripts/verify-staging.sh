#!/usr/bin/env bash
# Verify staging deployment status for a given route (or / by default)
# Usage: scripts/verify-staging.sh [route] [expected-sha]
# Example: scripts/verify-staging.sh /klienten
# Example: scripts/verify-staging.sh / 403a7ce8

set -euo pipefail

STAGING_BASE="https://staging.aivio.health"
ROUTE="${1:-/}"
EXPECTED_SHA="${2:-}"
REPO="aiviohealth-cmyk/platform"

echo "=== Staging Verification ==="
echo "URL: $STAGING_BASE$ROUTE"

# 1. HTTP check
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$STAGING_BASE$ROUTE" 2>/dev/null)
if [[ "$HTTP_CODE" =~ ^(200|301|302|307|308)$ ]]; then
  echo "HTTP: $HTTP_CODE ✓"
else
  echo "HTTP: $HTTP_CODE ✗  (expected 2xx/3xx)"
  exit 1
fi

# 2. Last successful staging deploy SHA
LAST_DEPLOY=$(gh run list --repo "$REPO" --workflow=deploy-staging.yml --status=success --json headSha,updatedAt,url --limit=1 2>/dev/null)
if [[ -n "$LAST_DEPLOY" ]]; then
  DEPLOY_SHA=$(echo "$LAST_DEPLOY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['headSha'][:8] if d else 'unknown')" 2>/dev/null || echo "$LAST_DEPLOY" | grep -o '"headSha":"[^"]*"' | head -1 | sed 's/"headSha":"//;s/"//' | cut -c1-8)
  DEPLOY_URL=$(echo "$LAST_DEPLOY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['url'] if d else '')" 2>/dev/null || echo "")
  DEPLOY_AT=$(echo "$LAST_DEPLOY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['updatedAt'] if d else '')" 2>/dev/null || echo "")
  echo "Last deploy SHA: $DEPLOY_SHA (at $DEPLOY_AT)"
  echo "Deploy run: $DEPLOY_URL"
else
  echo "Last deploy SHA: unknown (gh CLI not available or no successful runs)"
fi

# 3. Check if expected SHA is included in deployed code
if [[ -n "$EXPECTED_SHA" ]]; then
  if git merge-base --is-ancestor "$EXPECTED_SHA" "$DEPLOY_SHA" 2>/dev/null; then
    echo "Expected SHA $EXPECTED_SHA: included in deploy ✓"
  else
    echo "Expected SHA $EXPECTED_SHA: NOT in deploy ✗"
    echo "  → This feature is on develop but not yet deployed to staging"
    exit 1
  fi
fi

echo "=== Staging OK ==="
